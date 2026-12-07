import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getConfig } from '../src/config/pilot-settings';
import { beginIdempotent, completeIdempotent } from '../src/database/idempotency-store';
import { createPool, type Db } from '../src/database/db';
import { queryAudit, recordAudit, verifyAuditChain } from '../src/modules/audit-logs/audit.repository';
import {
  ApprovalDecisionError, decideApproval, escalateOverdue, getApproval, listApprovals, requestApproval as createApproval,
} from '../src/modules/administration/approvals.service';
import { createAuthUser, resetTestDatabase, testDatabaseUrl } from '@mtaani/supabase-client/testing';
import { decodeCursor, toPage } from '../src/common/utils/pagination';

let db: Db;
const amina = randomUUID(); // finance manager (maker)
const daniel = randomUUID(); // finance manager (checker)
const njeri = randomUUID(); // ops manager

beforeAll(async () => {
  db = createPool(testDatabaseUrl());
});
afterAll(async () => db.end());
beforeEach(async () => {
  await resetTestDatabase(db);
  for (const id of [amina, daniel, njeri]) await createAuthUser(db, id);
});

const expectDbError = async (p: Promise<unknown>, pattern: RegExp) => {
  await expect(p).rejects.toThrow(pattern);
};

describe('audit log (D-14)', () => {
  it('is append-only, even for the table owner', async () => {
    const id = await recordAudit(db, {
      actorId: amina,
      actorKind: 'staff',
      action: 'x.test',
      actionGroup: 'test',
    });
    await expectDbError(
      db.query('update public.audit_log set action = $1 where id = $2', ['y', id]),
      /append-only/,
    );
    await expectDbError(db.query('delete from public.audit_log where id = $1', [id]), /append-only/);
    await expectDbError(db.query('truncate public.audit_log'), /append-only/);
  });

  it('chains every entry and detects tampering', async () => {
    for (let i = 0; i < 5; i++)
      await recordAudit(db, { actorId: null, actorKind: 'system', action: `a.${i}`, actionGroup: 'test' });
    expect(await verifyAuditChain(db)).toBeNull();
    // Simulate an attacker with superuser rights bypassing the trigger.
    await db.query('alter table public.audit_log disable trigger audit_append_only');
    await db.query(`update public.audit_log set action = 'a.tampered' where action = 'a.2'`);
    await db.query('alter table public.audit_log enable trigger audit_append_only');
    expect(await verifyAuditChain(db)).not.toBeNull();
  });

  it('filters by administrator, action, account, transaction and date (A18)', async () => {
    await recordAudit(db, {
      actorId: amina,
      actorKind: 'staff',
      action: 'ledger.adjustment.posted',
      actionGroup: 'money',
      accountType: 'shop',
      accountId: 'S-1',
      transactionRef: 'JE-1',
    });
    await recordAudit(db, {
      actorId: njeri,
      actorKind: 'staff',
      action: 'verification.ask_changes',
      actionGroup: 'verification',
      accountType: 'shop',
      accountId: 'S-2',
    });
    expect(await queryAudit(db, { actor: amina, limit: 10 })).toHaveLength(1);
    expect(await queryAudit(db, { action: 'verification.ask_changes', limit: 10 })).toHaveLength(1);
    expect(await queryAudit(db, { accountType: 'shop', accountId: 'S-1', limit: 10 })).toHaveLength(1);
    expect(await queryAudit(db, { transaction: 'JE-1', limit: 10 })).toHaveLength(1);
    expect(
      await queryAudit(db, { from: new Date(Date.now() + 60_000).toISOString(), limit: 10 }),
    ).toHaveLength(0);
  });
});

describe('approvals (D-6 maker-checker)', () => {
  const topup = {
    action: 'float.topup' as const,
    payload: { amountKsh: 400000 },
    reason: 'Float below 48 h need',
    dueInSeconds: 3600,
  };

  it('the requester cannot approve their own request', async () => {
    const a = await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' });
    await expect(
      decideApproval(db, a.ref, 'approved', { userId: amina, staffRole: 'finance_manager' }, 'ok'),
    ).rejects.toMatchObject({ code: 'SELF_APPROVAL_FORBIDDEN' });
  });

  it('the database refuses self-approval even if the service layer is bypassed', async () => {
    const a = await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' });
    await expectDbError(
      db.query(
        `update public.approval_requests set status='approved', decided_by=$1, decision_note='x', decided_at=now() where ref=$2`,
        [amina, a.ref],
      ),
      /approval_no_self_decision/,
    );
  });

  it('a decision needs a note, and decided requests are frozen', async () => {
    const a = await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' });
    await expectDbError(
      db.query(
        `update public.approval_requests set status='approved', decided_by=$1, decided_at=now() where ref=$2`,
        [daniel, a.ref],
      ),
      /approval_decision_recorded/,
    );
    const done = await decideApproval(
      db,
      a.ref,
      'approved',
      { userId: daniel, staffRole: 'finance_manager' },
      'Forecast checked',
    );
    expect(done.status).toBe('approved');
    await expectDbError(
      db.query(`update public.approval_requests set status='rejected' where ref=$1`, [a.ref]),
      /already approved/,
    );
    await expect(
      decideApproval(db, a.ref, 'rejected', { userId: njeri, staffRole: 'finance_manager' }, 'x'),
    ).rejects.toBeInstanceOf(ApprovalDecisionError);
  });

  it('only allowed roles can decide', async () => {
    const a = await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' });
    await expect(
      decideApproval(db, a.ref, 'approved', { userId: njeri, staffRole: 'ops_manager' }, 'ok'),
    ).rejects.toMatchObject({ code: 'ROLE_NOT_ALLOWED' });
  });

  it('inbox views separate pending, approved, rejected and escalated', async () => {
    const a = await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' });
    const b = await createApproval(db, {
      ...topup,
      requestedBy: amina,
      requesterRole: 'finance_manager',
      dueInSeconds: 0,
    });
    const c = await createApproval(db, { ...topup, requestedBy: njeri, requesterRole: 'ops_manager' });
    await decideApproval(
      db,
      c.ref,
      'rejected',
      { userId: daniel, staffRole: 'finance_manager' },
      'Not enough evidence',
    );
    expect(await escalateOverdue(db)).toEqual([b.ref]);
    const me = { userId: daniel, staffRole: 'finance_manager' as const };
    expect((await listApprovals(db, 'waiting_for_me', me)).map((x) => x.ref)).toEqual([a.ref]);
    expect((await listApprovals(db, 'escalated', me)).map((x) => x.ref)).toEqual([b.ref]);
    expect((await listApprovals(db, 'rejected', me)).map((x) => x.ref)).toEqual([c.ref]);
    expect(
      (await listApprovals(db, 'requested_by_me', { userId: amina, staffRole: 'finance_manager' })).length,
    ).toBe(2);
    expect((await getApproval(db, b.ref))?.status).toBe('escalated');
    // Escalation never approves anything.
    expect((await listApprovals(db, 'approved', me)).length).toBe(0);
  });

  it('the inbox pages through every request exactly once, newest first, with the action filter in SQL', async () => {
    const made: string[] = [];
    for (let i = 0; i < 5; i++) made.push((await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' })).ref);
    const me = { userId: daniel, staffRole: 'finance_manager' as const };
    const seen: string[] = [];
    let cursor: string | null = null;
    let pages = 0;
    do {
      const rows = await listApprovals(db, 'waiting_for_me', me, { limit: 2, action: 'float.topup', after: decodeCursor(cursor ?? undefined, 2) });
      const page = toPage(rows, 2, (r) => r.cursorKey);
      seen.push(...page.items.map((r) => r.ref));
      cursor = page.nextCursor;
      pages++;
    } while (cursor && pages < 10);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen).toEqual(expect.arrayContaining(made));
    expect(seen.slice(0, 5)).toEqual([...made].reverse());
    expect(pages).toBe(Math.ceil(seen.length / 2)); // no empty trailing page
    // Filtering by another action is done by the database, before the limit.
    expect(await listApprovals(db, 'waiting_for_me', me, { action: 'staff.mfa_reset' })).toEqual([]);
  });

  it('every request and decision is in the audit log', async () => {
    const a = await createApproval(db, { ...topup, requestedBy: amina, requesterRole: 'finance_manager' });
    await decideApproval(db, a.ref, 'approved', { userId: daniel, staffRole: 'finance_manager' }, 'ok');
    const rows = await queryAudit(db, { transaction: a.ref, limit: 10 });
    expect(rows.map((r) => r.action).sort()).toEqual(['approval.approved', 'approval.requested']);
  });
});

describe('config (D-19)', () => {
  it('pilot values are seeded and labelled pilot', async () => {
    const c = await getConfig<number>(db, 'commission.rate_bp');
    expect(c).toMatchObject({ value: 800, label: 'pilot' });
    expect((await getConfig<string>(db, 'payments.mode')).value).toBe('sandbox');
  });
  it('published values are immutable', async () => {
    await expectDbError(
      db.query(`update public.config_values set value='900' where key='commission.rate_bp'`),
      /immutable/,
    );
    await expectDbError(
      db.query(`delete from public.config_values where key='commission.rate_bp'`),
      /cannot be deleted/,
    );
  });
});

describe('idempotency', () => {
  it('replays the stored response and rejects a different body with the same key', async () => {
    expect(await beginIdempotent(db, amina, 'POST /x', 'key-12345678', 'h1')).toEqual({ state: 'new' });
    expect(await beginIdempotent(db, amina, 'POST /x', 'key-12345678', 'h1')).toEqual({
      state: 'in_progress',
    });
    await completeIdempotent(db, amina, 'POST /x', 'key-12345678', 201, { ok: true });
    expect(await beginIdempotent(db, amina, 'POST /x', 'key-12345678', 'h1')).toEqual({
      state: 'replay',
      status: 201,
      body: { ok: true },
    });
    expect(await beginIdempotent(db, amina, 'POST /x', 'key-12345678', 'h2')).toEqual({ state: 'mismatch' });
  });
});

describe('row level security', () => {
  const asUser = async (uid: string, sql: string, args: unknown[] = []) => {
    const c = await db.connect();
    try {
      await c.query('begin');
      await c.query(`select set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify({ sub: uid, role: 'authenticated' }),
      ]);
      await c.query('set local role authenticated');
      return await c.query(sql, args);
    } finally {
      await c.query('rollback');
      c.release();
    }
  };

  it('a user sees only their own profile and cannot change protected columns', async () => {
    await db.query(
      `insert into public.profiles (id, phone_e164) values ($1, '+254712345678'), ($2, '+254700000001')`,
      [amina, njeri],
    );
    const rows = await asUser(amina, 'select id from public.profiles');
    expect(rows.rows.map((r) => r.id)).toEqual([amina]);
    await expect(
      asUser(amina, `update public.profiles set status='active' where id=$1`, [amina]),
    ).rejects.toThrow(/permission denied/);
    const ok = await asUser(amina, `update public.profiles set locale='sw' where id=$1`, [amina]);
    expect(ok.rowCount).toBe(1);
  });

  it('clients cannot read or write staff-only tables', async () => {
    for (const t of [
      'audit_log',
      'approval_requests',
      'config_values',
      'staff_members',
      'idempotency_keys',
    ]) {
      await expect(asUser(amina, `select * from public.${t}`)).rejects.toThrow(/permission denied/);
    }
    await expect(
      asUser(
        amina,
        `insert into public.audit_log (actor_kind, action, action_group) values ('user','x','x')`,
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it('every table in public has RLS enabled', async () => {
    const res = await db.query(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                 where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(res.rows).toEqual([]);
  });
});
