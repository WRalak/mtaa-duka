// Creates each app's local env file from its .env.example if it does not exist yet. Never overwrites.
//   pnpm setup:env
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const files = [
  ['backend/.env.example', 'backend/.env'],
  ['admin/.env.example', 'admin/.env.local'],
  ['customer/.env.example', 'customer/.env'],
  ['shop/.env.example', 'shop/.env'],
  ['rider/.env.example', 'rider/.env'],
];
for (const [from, to] of files) {
  if (existsSync(join(root, to))) console.log(`kept    ${to}`);
  else {
    copyFileSync(join(root, from), join(root, to));
    console.log(`created ${to}`);
  }
}
