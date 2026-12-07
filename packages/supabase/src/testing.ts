import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type pg from 'pg';

type Db = pg.Pool | pg.Client;

const repoRoot = join(import.meta.dirname, '..', '..', '..');
const migrationsDir = join(repoRoot, 'infrastructure', 'supabase', 'migrations');

/**
 * TEST ONLY: recreate the public/app schemas and apply every migration in order on plain Postgres.
 * Real environments use the Supabase CLI (`supabase db push`).
 */
export async function resetTestDatabase(db: Db): Promise<void> {
  await db.query(`drop schema if exists public cascade; drop schema if exists app cascade; drop schema if exists auth cascade;
                  create schema public; grant all on schema public to public;`);
  await db.query(readFileSync(join(repoRoot, 'infrastructure', 'supabase', 'tests', 'supabase-shim.sql'), 'utf8'));
  for (const f of readdirSync(migrationsDir)
    .filter((x) => x.endsWith('.sql'))
    .sort()) {
    await db.query(readFileSync(join(migrationsDir, f), 'utf8'));
  }
}

export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url)
    throw new Error(
      'TEST_DATABASE_URL is not set. Run `npm run db:test:start` and export the printed variables.',
    );
  return url;
}

export async function createAuthUser(db: Db, id: string, email?: string): Promise<void> {
  await db.query('insert into auth.users (id, email) values ($1, $2) on conflict do nothing', [
    id,
    email ?? null,
  ]);
}
