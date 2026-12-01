import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openApiDocument } from '../src/openapi';

const out = join(import.meta.dirname, '..', '..', '..', 'openapi', 'openapi.json');
mkdirSync(join(out, '..'), { recursive: true });
writeFileSync(out, JSON.stringify(openApiDocument(), null, 2) + '\n');
console.log(`wrote ${out}`);
