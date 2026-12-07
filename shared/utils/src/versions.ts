/** Compares dotted numeric versions (`1.10.0` > `1.9.3`). Missing parts count as 0. Non-numeric parts are an error. */
export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const parse = (v: string) => {
    const parts = v.split('.').map((p) => {
      if (!/^\d+$/.test(p)) throw new Error(`not a version: ${v}`);
      return Number(p);
    });
    return parts;
  };
  const pa = parse(a), pb = parse(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  return 0;
}

export interface ClientInfo {
  app: 'customer' | 'shop' | 'rider';
  version: string;
  build: number | null;
  platform: 'android' | 'ios' | null;
}

/** Parses the X-Client header sent by the mobile apps: `customer/1.2.0 (34) android`. Returns null when absent or malformed. */
export function parseClientHeader(value: string | undefined | null): ClientInfo | null {
  const m = /^(customer|shop|rider)\/(\d+\.\d+\.\d+)(?: \((\d+)\))?(?: (android|ios))?$/.exec((value ?? '').trim());
  if (!m) return null;
  return { app: m[1] as ClientInfo['app'], version: m[2]!, build: m[3] ? Number(m[3]) : null, platform: (m[4] as ClientInfo['platform']) ?? null };
}

export function formatClientHeader(c: ClientInfo): string {
  return `${c.app}/${c.version}${c.build !== null ? ` (${c.build})` : ''}${c.platform ? ` ${c.platform}` : ''}`;
}
