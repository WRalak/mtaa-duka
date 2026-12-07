export interface Summary {
  n: number;
  failures: number;
  min: number;
  p50: number;
  p95: number;
  p99: number;
  max: number;
  mean: number;
}

export function summarise(samplesMs: number[], failures = 0): Summary {
  const s = [...samplesMs].sort((a, b) => a - b);
  const q = (p: number) => (s.length ? s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]! : NaN);
  const r = (x: number) => Math.round(x * 10) / 10;
  return {
    n: s.length,
    failures,
    min: r(s[0] ?? NaN),
    p50: r(q(50)),
    p95: r(q(95)),
    p99: r(q(99)),
    max: r(s[s.length - 1] ?? NaN),
    mean: r(s.reduce((a, b) => a + b, 0) / (s.length || 1)),
  };
}

export async function measure(n: number, fn: () => Promise<unknown>, pauseMs = 200): Promise<Summary> {
  const out: number[] = [];
  let failures = 0;
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    try {
      await fn();
      out.push(performance.now() - t0);
    } catch {
      failures++;
    }
    if (pauseMs) await new Promise((r) => setTimeout(r, pauseMs));
  }
  return summarise(out, failures);
}
