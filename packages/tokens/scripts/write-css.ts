// Writes src/tokens.css (Tailwind v4 @theme) from the TypeScript tokens. Run: pnpm --filter @mtaani/tokens tokens:css
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cssVariables, webFontStack } from '../src';

export function themeCss(): string {
  const lines = Object.entries(cssVariables()).map(([k, v]) => `  ${k}: ${v};`);
  return `/* GENERATED from @mtaani/tokens — do not edit by hand. */\n@theme {\n  --font-sans: ${webFontStack};\n${lines.join('\n')}\n}\n`;
}

if (process.argv[1]?.endsWith('write-css.ts')) {
  writeFileSync(join(import.meta.dirname, '..', 'src', 'tokens.css'), themeCss());
  console.log('wrote src/tokens.css');
}
