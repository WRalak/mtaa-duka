// Creates each app's local env file from its .env.example if it does not exist yet. Never overwrites.
//   npm run setup:env
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const files = [
  ['apps/api/.env.example', 'apps/api/.env'],
  ['apps/worker/.env.example', 'apps/worker/.env'],
  ['apps/admin-web/.env.example', 'apps/admin-web/.env.local'],
  ['apps/customer-mobile/.env.example', 'apps/customer-mobile/.env'],
  ['apps/shop-mobile/.env.example', 'apps/shop-mobile/.env'],
  ['apps/rider-mobile/.env.example', 'apps/rider-mobile/.env'],
];
for (const [from, to] of files) {
  if (existsSync(join(root, to))) console.log(`kept    ${to}`);
  else {
    copyFileSync(join(root, from), join(root, to));
    console.log(`created ${to}`);
  }
}
