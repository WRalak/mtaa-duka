// Migration rules for every pull request (docs/database/DATABASE_SCHEMA.md, "Migration rules"):
//  1. Released migrations are immutable: a migration on the base branch may not be edited, renamed or deleted.
//  2. New migrations are numbered NNNN_snake_case.sql, continuing the sequence, and come with a down script.
//  3. Destructive statements belong to a "contract" step: the file must say `-- contract-step: <why it is safe now>`,
//     i.e. no deployed API or worker version still uses what is removed (expand → migrate → contract).
// Usage: node check-migrations.mjs <base-ref>   (e.g. origin/main)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MIGRATIONS = 'supabase/migrations';

const DESTRUCTIVE = [
  [/\bdrop\s+(table|column|schema|type|view|function|policy|trigger|index)\b/i, 'DROP'],
  [/\brename\s+(column\s+\w+\s+)?to\b/i, 'RENAME'],
  [/\balter\s+column\s+\w+\s+(set\s+data\s+)?type\b/i, 'column type change'],
  [/\balter\s+column\s+\w+\s+set\s+not\s+null\b/i, 'SET NOT NULL on an existing column'],
  // A TRUNCATE statement, not `revoke … truncate` or `before truncate on` triggers, which protect data.
  [/(^|;)\s*truncate\b/i, 'TRUNCATE'],
];

export function destructiveStatements(sql) {
  const code = sql.replace(/--[^\n]*/g, '');
  return DESTRUCTIVE.filter(([re]) => re.test(code)).map(([, what]) => what);
}

/**
 * A migration moved to MIGRATIONS from another folder (e.g. infrastructure/supabase/migrations → supabase/migrations,
 * ADR 0004) shows up as "added" in a rename-blind diff. It is not new if the base branch had a file with the same name
 * (relative to its migrations folder) and identical content. `baseFiles` maps that relative name to its blob hash.
 */
export function withoutMoves(changes, baseFiles, headHash) {
  return changes.filter((c) => {
    if (c.status !== 'A' || !c.path.startsWith(`${MIGRATIONS}/`)) return true;
    const rel = c.path.slice(MIGRATIONS.length + 1);
    return !(rel in baseFiles && baseFiles[rel] === headHash(c.path));
  });
}

/** Paths of the base branch's migrations, wherever its migrations folder was, keyed by name relative to that folder. */
export function baseMigrationFiles(lsTreeOutput) {
  const files = {};
  for (const line of lsTreeOutput.split('\n')) {
    const m = /^\S+ blob (\w+)\t(?:.*\/)?supabase\/migrations\/((?:down\/)?[^/]+\.sql)$/.exec(line);
    if (m) files[m[2]] = m[1];
  }
  return files;
}

/** @param changes array of { status: 'A'|'M'|'D'|'R', path } relative to the repo root */
export function checkMigrationChanges(changes, readFile, existingNames) {
  const problems = [];
  const released = changes.filter((c) => c.path.startsWith(`${MIGRATIONS}/`) && !c.path.includes('/down/') && c.status !== 'A');
  for (const c of released) problems.push(`${c.path}: released migrations are immutable (${c.status === 'D' ? 'deleted' : 'changed'}); add a new migration instead`);
  const added = changes.filter((c) => c.status === 'A' && c.path.startsWith(`${MIGRATIONS}/`) && !c.path.includes('/down/') && c.path.endsWith('.sql'));
  const numbers = existingNames.map((n) => Number(n.slice(0, 4))).filter(Number.isFinite);
  let next = Math.max(0, ...numbers) + 1;
  for (const c of added.sort((a, b) => a.path.localeCompare(b.path))) {
    const name = c.path.split('/').pop();
    const m = /^(\d{4})_[a-z0-9_]+\.sql$/.exec(name);
    if (!m) problems.push(`${c.path}: name must be NNNN_snake_case.sql`);
    else {
      if (Number(m[1]) !== next) problems.push(`${c.path}: expected number ${String(next).padStart(4, '0')}`);
      next = Number(m[1]) + 1;
    }
    const sql = readFile(c.path);
    const destructive = destructiveStatements(sql);
    if (destructive.length && !/^--\s*contract-step:\s*\S/m.test(sql))
      problems.push(`${c.path}: ${destructive.join(', ')} needs a "-- contract-step: <reason>" line (expand → migrate → contract)`);
    const down = c.path.replace(`${MIGRATIONS}/`, `${MIGRATIONS}/down/`).replace(/\.sql$/, '.down.sql');
    if (!changes.some((x) => x.path === down) && readFile(down) === null) problems.push(`${c.path}: add ${down} (development rollback)`);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.argv[2] ?? 'origin/main';
  const root = execFileSync('git', ['rev-parse', '--show-toplevel']).toString().trim();
  const git = (...args) => execFileSync('git', args, { cwd: root }).toString().trim();
  const diff = git('diff', '--name-status', '--no-renames', `${base}...HEAD`, '--', MIGRATIONS);
  const all = diff ? diff.split('\n').map((l) => { const [status, path] = l.split('\t'); return { status: status[0], path }; }) : [];
  const baseFiles = baseMigrationFiles(git('ls-tree', '-r', base));
  const changes = withoutMoves(all, baseFiles, (p) => git('rev-parse', `HEAD:${p}`));
  const existing = Object.keys(baseFiles).filter((n) => !n.startsWith('down/'));
  const read = (p) => { try { return readFileSync(join(root, p), 'utf8'); } catch { return null; } };
  const problems = checkMigrationChanges(changes, read, existing.filter((n) => /^\d{4}_.*\.sql$/.test(n)));
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`Migrations OK (${changes.length} change(s) since ${base})`);
}
