import { boundaryProblems, type BoundaryProblem } from '@mtaani/utils';
import { ReleasePolicyBody, ServiceAreaSettings } from '@mtaani/validation';
import type { z } from 'zod';

type Settings = z.infer<typeof ServiceAreaSettings>;

const PROBLEM_TEXT: Record<BoundaryProblem, string> = {
  not_a_polygon: 'The boundary must be a GeoJSON Polygon or MultiPolygon.',
  too_few_points: 'Each ring needs at least 4 points (the last one repeats the first).',
  too_many_points: 'The boundary has more than 5,000 points. Simplify it first.',
  not_closed: 'Each ring must end where it starts.',
  out_of_range: 'A point is outside valid coordinates. GeoJSON lists longitude first, then latitude.',
  self_intersecting: 'The boundary crosses itself.',
  zero_area: 'The boundary has no area.',
};

/** Accepts a bare geometry, a Feature, or a FeatureCollection holding exactly one feature (what mapping tools export). */
export function parseBoundary(text: string): { boundary: Settings['boundary'] } | { error: string } {
  const t = text.trim();
  if (!t) return { boundary: null };
  let json: unknown;
  try {
    json = JSON.parse(t);
  } catch {
    return { error: 'The boundary is not valid JSON.' };
  }
  let g = json as { type?: string; geometry?: unknown; features?: { geometry?: unknown }[] };
  if (g?.type === 'FeatureCollection') {
    if (!Array.isArray(g.features) || g.features.length !== 1) return { error: 'Upload one area at a time: the file must hold exactly one shape.' };
    g = g.features[0]?.geometry as typeof g;
  } else if (g?.type === 'Feature') g = g.geometry as typeof g;
  const problems = boundaryProblems(g);
  if (problems.length) return { error: problems.map((p) => PROBLEM_TEXT[p]).join(' ') };
  const parsed = ServiceAreaSettings.shape.boundary.safeParse(g);
  return parsed.success ? { boundary: parsed.data } : { error: PROBLEM_TEXT.not_a_polygon };
}

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : Number(s);
};
const text = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s === '' ? null : s;
};

/** A27 editor form → API body. Empty fields stay empty (null): nothing is filled in for the person. */
export function areaFormToSettings(form: FormData): { body: Settings } | { error: string } {
  const b = parseBoundary(String(form.get('boundary') ?? ''));
  if ('error' in b) return b;
  const candidate = {
    name: String(form.get('name') ?? '').trim(),
    boundary: b.boundary,
    boundaryNote: text(form.get('boundaryNote')),
    deliveryFeeKsh: num(form.get('deliveryFeeKsh')),
    extraShopFeeKsh: num(form.get('extraShopFeeKsh')),
    distanceChargePerKmKsh: num(form.get('distanceChargePerKmKsh')),
    distanceChargeFromKm: num(form.get('distanceChargeFromKm')),
    maxShopsPerOrder: num(form.get('maxShopsPerOrder')),
    shopRequestRadiusM: num(form.get('shopRequestRadiusM')),
    orderingOpens: text(form.get('orderingOpens')),
    orderingCloses: text(form.get('orderingCloses')),
    acceptingOrders: form.get('acceptingOrders') === 'on',
  };
  const parsed = ServiceAreaSettings.safeParse(candidate);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue?.path[0] ?? '');
    return { error: `${FIELD_LABEL[field] ?? 'A field'}: ${issue?.message ?? 'is not valid.'}` };
  }
  return { body: parsed.data };
}

const FIELD_LABEL: Record<string, string> = {
  name: 'Name', boundaryNote: 'Boundary note', deliveryFeeKsh: 'Delivery fee', extraShopFeeKsh: 'Extra shop fee',
  distanceChargePerKmKsh: 'Distance charge', distanceChargeFromKm: 'Distance charge starts at', maxShopsPerOrder: 'Max shops per order',
  shopRequestRadiusM: 'Shop request radius', orderingOpens: 'Ordering opens', orderingCloses: 'Ordering closes',
};

/** Only the fields that changed, so an edit to a live area asks approval for exactly what differs. */
export function changedFields(before: Partial<Record<keyof Settings, unknown>>, after: Settings): Partial<Settings> {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(after) as (keyof Settings)[]) {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) out[k] = after[k];
  }
  return out as Partial<Settings>;
}

/** The same rule the API applies before activation, shown up front. */
export function activationGaps(a: { boundary: unknown; deliveryFeeKsh: number | null; orderingOpens: string | null; orderingCloses: string | null }): string[] {
  const gaps: string[] = [];
  if (!a.boundary) gaps.push('boundary');
  if (a.deliveryFeeKsh === null) gaps.push('delivery fee');
  if (!a.orderingOpens || !a.orderingCloses) gaps.push('ordering hours');
  return gaps;
}

/** A28 change-request form → API body. */
export function releaseFormToBody(form: FormData): { body: z.infer<typeof ReleasePolicyBody> } | { error: string } {
  const parsed = ReleasePolicyBody.safeParse({
    app: form.get('app'),
    platform: form.get('platform'),
    minSupportedVersion: text(form.get('minSupportedVersion')),
    latestVersion: text(form.get('latestVersion')),
    storeUrl: text(form.get('storeUrl')),
    message: text(form.get('message')),
    reason: String(form.get('reason') ?? '').trim(),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const label: Record<string, string> = { minSupportedVersion: 'Minimum supported version', latestVersion: 'Latest version', storeUrl: 'Store link', message: 'Message', reason: 'Reason' };
    const field = String(issue?.path[0] ?? '');
    return { error: `${label[field] ?? 'A field'}: ${field === 'storeUrl' ? 'use the full https:// store link.' : field === 'reason' ? 'say why, in a few words.' : issue?.message}` };
  }
  return { body: parsed.data };
}
