import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clientReadableColumns } from '../src';
import { resetTestDatabase, testDatabaseUrl } from '../src/testing';

const root = join(import.meta.dirname, '..', '..', '..', 'infrastructure', 'supabase');
const norm = (s: string) => s.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
const migrations = norm(readdirSync(join(root, 'migrations')).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => readFileSync(join(root, 'migrations', f), 'utf8')).join('\n'));

describe('readable copies match the migrations', () => {
  it.each(readdirSync(join(root, 'schema', 'functions')).filter((f) => f.endsWith('.sql')))('functions/%s', (f) => {
    expect(migrations).toContain(norm(readFileSync(join(root, 'schema', 'functions', f), 'utf8')));
  });
  it.each(readdirSync(join(root, 'schema', 'policies')).filter((f) => f.endsWith('.sql')))('policies/%s', (f) => {
    const stmts = readFileSync(join(root, 'schema', 'policies', f), 'utf8').replace(/--[^\n]*/g, '').split(';').map(norm).filter(Boolean);
    for (const s of stmts) expect(migrations).toContain(s);
  });
});

describe('client types match the database', () => {
  const db = new pg.Pool({ connectionString: testDatabaseUrl() });
  beforeAll(() => resetTestDatabase(db));
  afterAll(() => db.end());
  it.each(Object.entries(clientReadableColumns))('%s', async (table, cols) => {
    const res = await db.query(`select column_name from information_schema.columns where table_schema='public' and table_name=$1 order by column_name`, [table]);
    expect(res.rows.map((r) => r.column_name).sort()).toEqual([...cols].sort());
  });
});
