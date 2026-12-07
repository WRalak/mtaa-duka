// LOCAL ONLY: wipe the local Postgres (docker compose or scripts/test-db.sh), apply every migration and the fake
// development seed, so `npm run dev -w @mtaani/api` has a schema to work with.
//   npm run db:reset            (uses DATABASE_URL, default postgres://postgres@localhost:54329/mtaani_test)
// Refuses any database that is not on this machine. Staging and production use `supabase db push` only.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

const url = process.env.DATABASE_URL ?? 'postgres://postgres@localhost:54329/mtaani_test';
const host = new URL(url).hostname;
if (!['localhost', '127.0.0.1', '::1'].includes(host)) {
  console.error(`Refusing to reset ${host}: db:reset only works on a local database.`);
  process.exit(1);
}

const root = join(import.meta.dirname, '..');
const supa = join(root, 'infrastructure', 'supabase');
// Right after `npm run db:up` Postgres may still be starting: retry for up to 30 seconds.
let db;
for (let i = 0; ; i++) {
  db = new pg.Client({ connectionString: url });
  try {
    await db.connect();
    break;
  } catch (e) {
    await db.end().catch(() => {});
    if (i >= 30) throw e;
    await new Promise((r) => setTimeout(r, 1000));
  }
}
try {
  await db.query(`drop schema if exists public cascade; drop schema if exists app cascade; drop schema if exists auth cascade;
                  create schema public; grant all on schema public to public;`);
  await db.query(readFileSync(join(supa, 'tests', 'supabase-shim.sql'), 'utf8'));
  const migrations = readdirSync(join(supa, 'migrations')).filter((f) => f.endsWith('.sql')).sort();
  for (const f of migrations) await db.query(readFileSync(join(supa, 'migrations', f), 'utf8'));
  await db.query(readFileSync(join(supa, 'seed', 'seed.sql'), 'utf8'));
  console.log(`Local database ready: ${migrations.length} migrations and the development seed applied (${url}).`);
} finally {
  await db.end();
}
