import { describe, expect, it } from 'vitest';
import { compareVersions, formatClientHeader, parseClientHeader } from '../src';

describe('versions', () => {
  it('compares numerically', () => {
    expect(compareVersions('1.10.0', '1.9.3')).toBe(1);
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
    expect(compareVersions('0.9.9', '1.0.0')).toBe(-1);
    expect(() => compareVersions('1.x', '1')).toThrow();
  });
  it('parses and formats the X-Client header', () => {
    const c = parseClientHeader('customer/1.2.0 (34) android');
    expect(c).toEqual({ app: 'customer', version: '1.2.0', build: 34, platform: 'android' });
    expect(formatClientHeader(c!)).toBe('customer/1.2.0 (34) android');
    expect(parseClientHeader('rider/2.0.1')).toEqual({ app: 'rider', version: '2.0.1', build: null, platform: null });
    for (const bad of ['', 'admin/1.0.0', 'customer/1.0', 'customer/1.0.0 (x) android', undefined]) expect(parseClientHeader(bad)).toBeNull();
  });
});
