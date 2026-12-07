// Fails if a mobile or browser bundle contains server-only configuration.
// Usage: node scan-client-bundles.mjs <dir> [<dir>...]
//   Optional CLIENT_SCAN_SECRET_VALUES: newline-separated real secret values (from CI secrets) that must not appear.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Names of server-only variables. Their presence in client code means a secret was (or could be) bundled. */
export const FORBIDDEN_NAMES = [
  'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_JWT_SECRET', 'DATABASE_URL', 'REDIS_URL', 'SEND_SMS_HOOK_SECRET',
  'AT_API_KEY', 'MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET', 'MPESA_PASSKEY', 'MPESA_B2C_SECURITY_CREDENTIAL',
  'GOOGLE_MAPS_SERVER_KEY', 'GOOGLE_MAPS_API_KEY', 'SENTRY_AUTH_TOKEN', 'RENDER_API_KEY', 'SUPABASE_ACCESS_TOKEN', 'SUPABASE_DB_PASSWORD',
];
const TEXT = /\.(m?js|cjs|json|html|map|txt|hbc|bundle)$/i;

/** JWTs whose payload says role=service_role (a Supabase service key). */
function serviceRoleJwts(text) {
  const found = [];
  for (const m of text.matchAll(/eyJ[\w-]{10,}\.(eyJ[\w-]{10,})\.[\w-]{10,}/g)) {
    try {
      const payload = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
      if (payload.role === 'service_role') found.push(m[0].slice(0, 12) + '…');
    } catch { /* not a JWT */ }
  }
  return found;
}

export function scanText(text, secretValues = []) {
  const problems = [];
  for (const n of FORBIDDEN_NAMES) if (new RegExp(`\\b${n}\\b`).test(text)) problems.push(`server variable name ${n}`);
  if (/postgres(ql)?:\/\/[^\s"'`]*@/.test(text)) problems.push('database connection string');
  for (const j of serviceRoleJwts(text)) problems.push(`Supabase service_role JWT ${j}`);
  for (const v of secretValues) if (v.length >= 8 && text.includes(v)) problems.push('a configured secret value');
  return problems;
}

function* files(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (TEXT.test(p)) yield p;
  }
}

export function scanDirs(dirs, secretValues = []) {
  const out = [];
  for (const d of dirs) for (const f of files(d)) for (const p of scanText(readFileSync(f, 'utf8'), secretValues)) out.push(`${f}: ${p}`);
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dirs = process.argv.slice(2);
  if (!dirs.length) throw new Error('usage: scan-client-bundles.mjs <dir>...');
  const secrets = (process.env.CLIENT_SCAN_SECRET_VALUES ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
  const problems = scanDirs(dirs, secrets);
  if (problems.length) {
    console.error(`Server-only configuration found in client bundles:\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log(`No server-only configuration in ${dirs.join(', ')}`);
}
