import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ESM scripts without type declarations
import { baseMigrationFiles, checkMigrationChanges, destructiveStatements, MIGRATIONS, withoutMoves } from '../src/check-migrations.mjs';
// @ts-expect-error plain ESM scripts without type declarations
import { missingPaths, workspaceDeps } from '../src/check-workflow-paths.mjs';
// @ts-expect-error plain ESM scripts without type declarations
import { scanDirs, scanText } from '../src/scan-client-bundles.mjs';

const root = join(import.meta.dirname, '..', '..', '..');
const jwt = (payload: object) =>
  ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify(payload)).toString('base64url'), 'c2lnbmF0dXJlLXNpZ25hdHVyZQ'].join('.');

describe('client bundle scan', () => {
  it('flags server variable names, connection strings, service-role keys and known secret values', () => {
    expect(scanText('const k = process.env.SUPABASE_SERVICE_ROLE_KEY')).toEqual(['server variable name SUPABASE_SERVICE_ROLE_KEY']);
    expect(scanText('"postgres://u:p@db.example:5432/x"')).toEqual(['database connection string']);
    expect(scanText(`key="${jwt({ role: 'service_role' })}"`)[0]).toMatch(/service_role JWT/);
    expect(scanText('abc s3cr3t-value xyz', ['s3cr3t-value'])).toEqual(['a configured secret value']);
  });
  it('allows public values: the anon key and EXPO_PUBLIC_* names', () => {
    expect(scanText(`EXPO_PUBLIC_SUPABASE_ANON_KEY="${jwt({ role: 'anon' })}" EXPO_PUBLIC_API_URL`)).toEqual([]);
  });
  it('scans directories recursively', () => {
    const d = mkdtempSync(join(tmpdir(), 'scan-'));
    mkdirSync(join(d, 'static'));
    writeFileSync(join(d, 'static', 'a.js'), 'x=MPESA_PASSKEY');
    writeFileSync(join(d, 'logo.png'), 'MPESA_PASSKEY');
    expect(scanDirs([d])).toEqual([`${join(d, 'static', 'a.js')}: server variable name MPESA_PASSKEY`]);
  });
});

describe('workflow path filters', () => {
  it('follow transitive workspace dependencies', () => {
    const deps = workspaceDeps(root, 'customer');
    expect(deps).toEqual(expect.arrayContaining(['shared/auth', 'shared/design-system', 'shared/constants', 'shared/config']));
    expect(deps).not.toContain('backend');
    expect(workspaceDeps(root, 'backend')).not.toContain('shared/design-system');
  });
  it('every deploy and build workflow covers its app and packages', () => {
    for (const [wf, app] of [
      ['deploy-backend.yml', 'backend'], ['deploy-admin.yml', 'admin'],
      ['deploy-customer.yml', 'customer'], ['deploy-shop.yml', 'shop'], ['deploy-rider.yml', 'rider'],
    ]) expect(missingPaths(root, wf, app), wf).toEqual([]);
  });
});

describe('migration rules', () => {
  const read = (files: Record<string, string>) => (p: string) => files[p] ?? null;
  const existing = ['0001_core.sql', '0002_pilot_config.sql', '0003_approval_escalation.sql', '0004_auth.sql'];
  it('released migrations are immutable', () => {
    const p = checkMigrationChanges([{ status: 'M', path: `${MIGRATIONS}/0001_core.sql` }], read({}), existing);
    expect(p[0]).toMatch(/immutable/);
  });
  it('new migrations continue the sequence and bring a down script', () => {
    const add = `${MIGRATIONS}/0005_orders.sql`;
    const down = `${MIGRATIONS}/down/0005_orders.down.sql`;
    expect(checkMigrationChanges([{ status: 'A', path: add }, { status: 'A', path: down }], read({ [add]: 'create table x (id int);', [down]: '' }), existing)).toEqual([]);
    const skip = `${MIGRATIONS}/0007_x.sql`;
    expect(checkMigrationChanges([{ status: 'A', path: skip }], read({ [skip]: 'select 1;' }), existing).join()).toMatch(/expected number 0005.*down/);
  });
  it('a migration moved to another folder unchanged is not new; an edited one is', () => {
    const base = baseMigrationFiles(
      ['100644 blob aaa\tinfrastructure/supabase/migrations/0001_core.sql', '100644 blob bbb\tinfrastructure/supabase/migrations/down/0001_core.down.sql', '100644 blob ccc\tREADME.md'].join('\n'),
    );
    expect(base).toEqual({ '0001_core.sql': 'aaa', 'down/0001_core.down.sql': 'bbb' });
    const moved = [{ status: 'A', path: `${MIGRATIONS}/0001_core.sql` }, { status: 'A', path: `${MIGRATIONS}/down/0001_core.down.sql` }];
    expect(withoutMoves(moved, base, (p: string) => (p.endsWith('down.sql') ? 'bbb' : 'aaa'))).toEqual([]);
    expect(withoutMoves(moved, base, () => 'edited')).toEqual(moved);
  });
  it('destructive statements need a contract-step note', () => {
    expect(destructiveStatements('alter table t drop column c; -- drop table y')).toEqual(['DROP']);
    expect(destructiveStatements('alter table t alter column c type bigint')).toEqual(['column type change']);
    expect(destructiveStatements('select 1;\ntruncate table t;')).toEqual(['TRUNCATE']);
    // Removing the TRUNCATE privilege or blocking it with a trigger protects data: not destructive.
    expect(destructiveStatements('revoke delete, truncate on public.t from service_role;\ncreate trigger t_no_truncate before truncate on public.t execute function f();')).toEqual([]);
    const add = `${MIGRATIONS}/0005_cleanup.sql`;
    const down = `${MIGRATIONS}/down/0005_cleanup.down.sql`;
    const files = { [down]: '' };
    expect(checkMigrationChanges([{ status: 'A', path: add }], read({ ...files, [add]: 'drop table old_x;' }), existing)[0]).toMatch(/contract-step/);
    expect(checkMigrationChanges([{ status: 'A', path: add }], read({ ...files, [add]: '-- contract-step: unused since backend@1.4.0\ndrop table old_x;' }), existing)).toEqual([]);
  });
});
