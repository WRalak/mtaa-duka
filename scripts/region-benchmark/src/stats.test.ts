import { describe, expect, it } from 'vitest';
import { compareMarkdown } from './compare';
import { summarise } from './stats';

describe('summarise', () => {
  it('computes nearest-rank percentiles', () => {
    const s = summarise(
      Array.from({ length: 100 }, (_, i) => i + 1),
      2,
    );
    expect(s).toMatchObject({ n: 100, failures: 2, min: 1, p50: 50, p95: 95, p99: 99, max: 100 });
  });
});

describe('compare', () => {
  it('flags runs from different networks as not comparable', () => {
    const r = (label: string, network: string, p95: number) => ({
      label,
      network,
      at: 'x',
      samples: 1,
      results: { t: summarise([p95]) },
    });
    const md = compareMarkdown(r('frankfurt', 'Safaricom 4G', 120), r('singapore', 'Airtel 4G', 300));
    expect(md).toContain('not comparable');
    expect(md).toContain('| t | 120 / 120 / 120 | 300 / 300 / 300 | frankfurt |');
  });
});
