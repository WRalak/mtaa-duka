/** npm run compare results/frankfurt-….json results/singapore-….json  → markdown table for the region decision record. */
import { readFileSync } from 'node:fs';
import type { Summary } from './stats';

interface Report {
  label: string;
  network: string;
  at: string;
  samples: number;
  results: Record<string, Summary>;
}

export function compareMarkdown(a: Report, b: Report): string {
  const keys = [...new Set([...Object.keys(a.results), ...Object.keys(b.results)])];
  const rows = keys.map((k) => {
    const x = a.results[k],
      y = b.results[k];
    const cell = (s?: Summary) =>
      s ? `${s.p50} / ${s.p95} / ${s.p99}${s.failures ? ` (${s.failures} failed)` : ''}` : '—';
    const better = x && y ? (x.p95 < y.p95 ? a.label : y.p95 < x.p95 ? b.label : 'tie') : '—';
    return `| ${k} | ${cell(x)} | ${cell(y)} | ${better} |`;
  });
  return [
    `Network: ${a.network}${a.network !== b.network ? ` / ${b.network} (⚠ different networks — not comparable)` : ''}`,
    `Runs: ${a.label} ${a.at}, ${b.label} ${b.at}`,
    '',
    `| Test (ms, p50 / p95 / p99) | ${a.label} | ${b.label} | Lower p95 |`,
    '|---|---|---|---|',
    ...rows,
  ].join('\n');
}

if (process.argv[1]?.endsWith('compare.ts')) {
  const [fa, fb] = process.argv.slice(2);
  if (!fa || !fb) throw new Error('usage: compare <reportA.json> <reportB.json>');
  console.log(compareMarkdown(JSON.parse(readFileSync(fa, 'utf8')), JSON.parse(readFileSync(fb, 'utf8'))));
}
