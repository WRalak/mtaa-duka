import { describe, expect, it } from 'vitest';
import { activationGaps, areaFormToSettings, changedFields, parseBoundary, releaseFormToBody } from '@/features/service-areas';

// A test square, not a real neighbourhood boundary.
const square = { type: 'Polygon', coordinates: [[[36.0, -1.0], [36.01, -1.0], [36.01, -1.01], [36.0, -1.01], [36.0, -1.0]]] };
const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe('boundary upload', () => {
  it('accepts a geometry, a Feature or a one-feature FeatureCollection', () => {
    expect(parseBoundary(JSON.stringify(square))).toEqual({ boundary: square });
    expect(parseBoundary(JSON.stringify({ type: 'Feature', properties: {}, geometry: square }))).toEqual({ boundary: square });
    expect(parseBoundary(JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: square }] }))).toEqual({ boundary: square });
  });
  it('leaves an empty boundary empty', () => {
    expect(parseBoundary('  ')).toEqual({ boundary: null });
  });
  it('explains what is wrong in plain words', () => {
    expect(parseBoundary('{nope')).toEqual({ error: 'The boundary is not valid JSON.' });
    expect(parseBoundary(JSON.stringify({ type: 'FeatureCollection', features: [] }))).toMatchObject({ error: expect.stringMatching(/exactly one shape/) });
    expect(parseBoundary(JSON.stringify({ type: 'Point', coordinates: [36, -1] }))).toMatchObject({ error: expect.stringMatching(/Polygon or MultiPolygon/) });
    const bowtie = { type: 'Polygon', coordinates: [[[0, 0], [1, 1], [1, 0], [0, 1], [0, 0]]] };
    expect(parseBoundary(JSON.stringify(bowtie))).toMatchObject({ error: expect.stringMatching(/crosses itself/) });
    const open = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]] };
    expect(parseBoundary(JSON.stringify(open))).toMatchObject({ error: expect.stringMatching(/end where it starts/) });
  });
});

describe('area form', () => {
  it('keeps blank settings blank instead of inventing values', () => {
    const r = areaFormToSettings(form({ name: 'Test area' }));
    expect(r).toEqual({ body: expect.objectContaining({ name: 'Test area', boundary: null, deliveryFeeKsh: null, orderingOpens: null, acceptingOrders: false }) });
  });
  it('reads numbers, hours and the pause switch', () => {
    const r = areaFormToSettings(form({ name: 'Test area', boundary: JSON.stringify(square), deliveryFeeKsh: '100', orderingOpens: '07:00', orderingCloses: '21:00', acceptingOrders: 'on' }));
    expect(r).toMatchObject({ body: { deliveryFeeKsh: 100, orderingOpens: '07:00', orderingCloses: '21:00', acceptingOrders: true, boundary: square } });
  });
  it('names the field that is wrong', () => {
    expect(areaFormToSettings(form({ name: 'Test area', orderingOpens: '7am' }))).toEqual({ error: 'Ordering opens: Use 24-hour time, e.g. 06:30.' });
    expect(areaFormToSettings(form({ name: 'Test area', deliveryFeeKsh: '-5' }))).toMatchObject({ error: expect.stringMatching(/^Delivery fee:/) });
  });
  it('sends only what changed', () => {
    const base = (areaFormToSettings(form({ name: 'Area A', deliveryFeeKsh: '100' })) as { body: never }).body;
    const next = (areaFormToSettings(form({ name: 'Area A', deliveryFeeKsh: '120' })) as { body: never }).body;
    expect(changedFields(base, next)).toEqual({ deliveryFeeKsh: 120 });
  });
  it('lists what activation still needs', () => {
    expect(activationGaps({ boundary: null, deliveryFeeKsh: null, orderingOpens: '07:00', orderingCloses: null })).toEqual(['boundary', 'delivery fee', 'ordering hours']);
    expect(activationGaps({ boundary: square as never, deliveryFeeKsh: 0, orderingOpens: '07:00', orderingCloses: '21:00' })).toEqual([]);
  });
});

describe('app version form', () => {
  const ok = { app: 'customer', platform: 'android', minSupportedVersion: '1.2.0', latestVersion: '1.3.0', storeUrl: 'https://play.google.com/store/apps/details?id=x', message: '', reason: 'Checkout fix' };
  it('builds the change request', () => {
    expect(releaseFormToBody(form(ok))).toEqual({ body: { ...ok, message: null } });
  });
  it('rejects a store link that is not https and a missing reason', () => {
    expect(releaseFormToBody(form({ ...ok, storeUrl: 'http://x' }))).toEqual({ error: 'Store link: use the full https:// store link.' });
    expect(releaseFormToBody(form({ ...ok, reason: '' }))).toEqual({ error: 'Reason: say why, in a few words.' });
    expect(releaseFormToBody(form({ ...ok, latestVersion: 'v2' }))).toEqual({ error: 'Latest version: Use a version like 1.4.0.' });
  });
});
