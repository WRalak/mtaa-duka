import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';
import { createAuthUser, resetTestDatabase, testDatabaseUrl } from '@mtaani/supabase-client/testing';
import { SignJWT } from 'jose';
import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { createPool, type Db } from '../src/database/db';
import { createLogger } from '../src/common/logging/logger';
import type { SmsSender } from '../src/integrations/sms';
import type { AuthAdmin } from '../src/integrations/supabase/auth-admin';

export const SECRET = 'test-secret-test-secret-test-secret-123';

export function testEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: testDatabaseUrl(),
    SUPABASE_JWT_SECRET: SECRET,
    LOG_LEVEL: 'info',
  });
}

export function captureLogger() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _e, cb) {
      lines.push(String(chunk));
      cb();
    },
  });
  return { logger: createLogger('info', stream), lines };
}

export async function setup() {
  const db: Db = createPool(testDatabaseUrl());
  await resetTestDatabase(db);
  const { logger, lines } = captureLogger();
  const sms = new FakeSms();
  const authAdmin = new FakeAuthAdmin(db);
  const app = createApp({ env: testEnv(), db, logger, sms, authAdmin });
  return { db, app, lines, sms, authAdmin };
}

/** Test double: records SMS instead of sending. */
export class FakeSms implements SmsSender {
  sent: { to: string; message: string }[] = [];
  fail = false;
  async send(to: string, message: string) {
    if (this.fail) throw new Error('provider down');
    this.sent.push({ to, message });
  }
}

/** Test double for Supabase Auth admin: creates the auth.users row Supabase would create. */
export class FakeAuthAdmin implements AuthAdmin {
  invited: string[] = [];
  banned: string[] = [];
  factorsDeletedFor: string[] = [];
  constructor(private db: Db) {}
  async inviteUserByEmail(email: string) {
    const id = randomUUID();
    await this.db.query('insert into auth.users (id, email) values ($1, $2)', [id, email]);
    this.invited.push(email);
    return { userId: id };
  }
  async banUser(userId: string) { this.banned.push(userId); }
  async deleteMfaFactors(userId: string) { this.factorsDeletedFor.push(userId); return 1; }
  deleted: string[] = [];
  failDelete = false;
  async deleteUser(userId: string) {
    if (this.failDelete) throw new Error('auth provider down');
    this.deleted.push(userId);
  }
}

export interface TokenOpts {
  sub?: string;
  phone?: string;
  sessionId?: string;
  roles?: string[];
  staffRole?: string | null;
  aal?: 'aal1' | 'aal2';
  secret?: string;
  expiresIn?: string;
}

export async function token(o: TokenOpts = {}) {
  return new SignJWT({
    role: 'authenticated',
    aal: o.aal ?? 'aal1',
    ...(o.phone ? { phone: o.phone } : {}),
    ...(o.sessionId ? { session_id: o.sessionId } : {}),
    app_metadata: { app_roles: o.roles ?? ['customer'], staff_role: o.staffRole ?? null },
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(o.sub ?? randomUUID())
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime(o.expiresIn ?? '5m')
    .sign(new TextEncoder().encode(o.secret ?? SECRET));
}

export async function staffUser(db: Db, staffRole: string) {
  const id = randomUUID();
  await createAuthUser(db, id, `${staffRole}.${id.slice(0, 6)}@mtaani.co.ke`);
  await db.query(
    `insert into public.staff_members (user_id, staff_role, status, email, region_scope, mfa_enrolled_at, activated_at) values ($1, $2, 'active', $3, 'all', now(), now())`,
    [id, staffRole, `${staffRole}.${id.slice(0, 6)}@mtaani.co.ke`],
  );
  await db.query(`insert into public.user_roles (user_id, role) values ($1, 'staff')`, [id]);
  return { id, token: await token({ sub: id, roles: ['staff'], staffRole, aal: 'aal2' }) };
}
