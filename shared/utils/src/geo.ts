/**
 * Service-area geometry (B-1, A-8). Boundaries are GeoJSON Polygon / MultiPolygon in WGS84, positions [lng, lat].
 * The API validates boundaries and checks delivery points with these functions; no boundary is ever hardcoded in
 * an app. Areas are neighbourhood-sized, so planar maths on lng/lat is accurate enough for containment and overlap;
 * areas in km² use a local equirectangular projection (good to well under 1 % at Nairobi's size).
 */
export type Position = [number, number];
export type LinearRing = Position[];
export type PolygonCoords = LinearRing[];
export type Boundary = { type: 'Polygon'; coordinates: PolygonCoords } | { type: 'MultiPolygon'; coordinates: PolygonCoords[] };
export interface BBox { minLng: number; minLat: number; maxLng: number; maxLat: number }
export interface LatLng { lat: number; lng: number }

/** Polygons of a boundary as a list (a Polygon is a MultiPolygon of one). */
export function polygonsOf(b: Boundary): PolygonCoords[] {
  return b.type === 'Polygon' ? [b.coordinates] : b.coordinates;
}

export function bboxOf(b: Boundary): BBox {
  let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
  for (const poly of polygonsOf(b)) for (const [lng, lat] of poly[0] ?? []) {
    minLng = Math.min(minLng, lng); maxLng = Math.max(maxLng, lng);
    minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
  }
  return { minLng, minLat, maxLng, maxLat };
}

export function bboxContains(bb: BBox, p: LatLng): boolean {
  return p.lng >= bb.minLng && p.lng <= bb.maxLng && p.lat >= bb.minLat && p.lat <= bb.maxLat;
}

/** Even-odd ray casting; points exactly on an edge count as inside (a gate on the boundary road is served). */
function inRing(ring: LinearRing, x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (onSegment([xj, yj], [xi, yi], [x, y])) return true;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inPolygon(poly: PolygonCoords, x: number, y: number): boolean {
  const [outer, ...holes] = poly;
  if (!outer || !inRing(outer, x, y)) return false;
  // A point on a hole's edge stays inside the polygon.
  return !holes.some((h) => inRing(h, x, y) && !ringEdges(h).some(([a, b]) => onSegment(a, b, [x, y])));
}

export function pointInBoundary(b: Boundary, p: LatLng): boolean {
  return polygonsOf(b).some((poly) => inPolygon(poly, p.lng, p.lat));
}

function ringEdges(ring: LinearRing): [Position, Position][] {
  const out: [Position, Position][] = [];
  for (let i = 0; i < ring.length - 1; i++) out.push([ring[i]!, ring[i + 1]!]);
  return out;
}

const EPS = 1e-12;
function cross(o: Position, a: Position, b: Position): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}
function onSegment(a: Position, b: Position, p: Position): boolean {
  return Math.abs(cross(a, b, p)) <= EPS
    && Math.min(a[0], b[0]) - EPS <= p[0] && p[0] <= Math.max(a[0], b[0]) + EPS
    && Math.min(a[1], b[1]) - EPS <= p[1] && p[1] <= Math.max(a[1], b[1]) + EPS;
}
/** Proper crossing of two segments (touching at an end or overlapping along a line counts as not crossing). */
function segmentsCross(a: Position, b: Position, c: Position, d: Position): boolean {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  return ((d1 > EPS && d2 < -EPS) || (d1 < -EPS && d2 > EPS)) && ((d3 > EPS && d4 < -EPS) || (d3 < -EPS && d4 > EPS));
}

/** Signed area of a ring in degrees² (positive = counter-clockwise). */
function ringArea(ring: LinearRing): number {
  let s = 0;
  for (let i = 0; i < ring.length - 1; i++) s += ring[i]![0] * ring[i + 1]![1] - ring[i + 1]![0] * ring[i]![1];
  return s / 2;
}

/** Approximate area in km² (outer rings minus holes). */
export function areaKm2(b: Boundary): number {
  const bb = bboxOf(b);
  const lat0 = ((bb.minLat + bb.maxLat) / 2) * (Math.PI / 180);
  const kmPerDegLat = 110.574;
  const kmPerDegLng = 111.32 * Math.cos(lat0);
  let deg2 = 0;
  for (const [outer, ...holes] of polygonsOf(b)) {
    deg2 += Math.abs(ringArea(outer ?? []));
    for (const h of holes) deg2 -= Math.abs(ringArea(h));
  }
  return deg2 * kmPerDegLat * kmPerDegLng;
}

export type BoundaryProblem =
  | 'not_a_polygon' | 'too_few_points' | 'too_many_points' | 'not_closed' | 'out_of_range' | 'self_intersecting' | 'zero_area';

const MAX_POINTS = 5000;

/** Checks a boundary before it is stored. Returns the problems found (empty = valid). */
export function boundaryProblems(input: unknown): BoundaryProblem[] {
  const b = input as Partial<Boundary> | null;
  if (!b || (b.type !== 'Polygon' && b.type !== 'MultiPolygon') || !Array.isArray(b.coordinates)) return ['not_a_polygon'];
  const polys = b.type === 'Polygon' ? [b.coordinates as unknown] : (b.coordinates as unknown[]);
  if (polys.length === 0) return ['not_a_polygon'];
  const problems = new Set<BoundaryProblem>();
  let points = 0;
  for (const poly of polys) {
    if (!Array.isArray(poly) || poly.length === 0) { problems.add('not_a_polygon'); continue; }
    for (const ring of poly as unknown[]) {
      if (!Array.isArray(ring) || ring.some((p) => !Array.isArray(p) || p.length < 2 || !p.slice(0, 2).every((n) => typeof n === 'number' && Number.isFinite(n)))) {
        problems.add('not_a_polygon'); continue;
      }
      const r = ring as Position[];
      points += r.length;
      if (r.length < 4) { problems.add('too_few_points'); continue; }
      const [f, l] = [r[0]!, r[r.length - 1]!];
      if (f[0] !== l[0] || f[1] !== l[1]) problems.add('not_closed');
      if (r.some(([lng, lat]) => lng < -180 || lng > 180 || lat < -90 || lat > 90)) problems.add('out_of_range');
      if (Math.abs(ringArea(r)) <= EPS) problems.add('zero_area');
      const edges = ringEdges(r);
      for (let i = 0; i < edges.length && !problems.has('self_intersecting'); i++)
        for (let j = i + 2; j < edges.length; j++) {
          if (i === 0 && j === edges.length - 1) continue; // first and last edges share the closing point
          if (segmentsCross(edges[i]![0], edges[i]![1], edges[j]![0], edges[j]![1])) { problems.add('self_intersecting'); break; }
        }
    }
  }
  if (points > MAX_POINTS) problems.add('too_many_points');
  return [...problems];
}

/** Whether two boundaries share any interior area (touching along an edge does not count). */
export function boundariesOverlap(a: Boundary, b: Boundary): boolean {
  const ba = bboxOf(a), bb = bboxOf(b);
  if (ba.maxLng < bb.minLng || bb.maxLng < ba.minLng || ba.maxLat < bb.minLat || bb.maxLat < ba.minLat) return false;
  const pa = polygonsOf(a), pb = polygonsOf(b);
  for (const p of pa) for (const q of pb) {
    const ea = p.flatMap(ringEdges), eb = q.flatMap(ringEdges);
    if (ea.some(([s, t]) => eb.some(([u, v]) => segmentsCross(s, t, u, v)))) return true;
    // No crossings: one may lie inside the other. Test a point strictly inside each (centroid of a small triangle).
    if (interiorPoint(p) && inPolygonStrict(q, interiorPoint(p)!)) return true;
    if (interiorPoint(q) && inPolygonStrict(p, interiorPoint(q)!)) return true;
  }
  return false;
}

function inPolygonStrict(poly: PolygonCoords, pt: Position): boolean {
  if (poly.some((r) => ringEdges(r).some(([a, b]) => onSegment(a, b, pt)))) return false;
  return inPolygon(poly, pt[0], pt[1]);
}

/** A point strictly inside a polygon: try midpoints between edge midpoints and vertices until one is inside. */
function interiorPoint(poly: PolygonCoords): Position | null {
  const outer = poly[0] ?? [];
  for (let i = 0; i + 2 < outer.length; i++) {
    const [a, b, c] = [outer[i]!, outer[i + 1]!, outer[i + 2]!];
    const cand: Position = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
    if (inPolygonStrict(poly, cand)) return cand;
  }
  return null;
}
