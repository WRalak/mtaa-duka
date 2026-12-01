import { colors, risk } from './colors';
import { radii } from './layout';
import { typeScale } from './typography';

/** CSS custom properties consumed by the admin app's Tailwind v4 theme (see apps/admin/app/globals.css). */
export function cssVariables(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(colors)) vars[`--color-${kebab(k)}`] = v;
  for (const [k, v] of Object.entries(risk)) {
    vars[`--color-risk-${k}`] = v.fg;
    vars[`--color-risk-${k}-bg`] = v.bg;
  }
  for (const [k, v] of Object.entries(radii)) vars[`--radius-${k}`] = `${v}px`;
  for (const [k, v] of Object.entries(typeScale)) {
    vars[`--text-${k}`] = `${v.size}px`;
    vars[`--text-${k}--line-height`] = `${v.lineHeight}px`;
  }
  return vars;
}

function kebab(s: string): string {
  return s.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();
}
