import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { areaKm2, bboxOf, boundariesOverlap, boundaryProblems, pointInBoundary, type Boundary } from '../src/geo';

// Test shapes only: abstract squares, not real neighbourhood boundaries (those come from the admin, A-8).
const square = (x: number, y: number, s: number): Boundary => ({
  type: 'Polygon',
  coordinates: [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]],
});

describe('service-area geometry', () => {
  it('validates boundaries', () => {
    expect(boundaryProblems(square(0, 0, 1))).toEqual([]);
    expect(boundaryProblems({ type: 'Point', coordinates: [0, 0] })).toEqual(['not_a_polygon']);
    expect(boundaryProblems({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [0, 0]]] })).toContain('too_few_points');
    expect(boundaryProblems({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1]]] })).toContain('not_closed');
    expect(boundaryProblems({ type: 'Polygon', coordinates: [[[0, 0], [1, 1], [1, 0], [0, 1], [0, 0]]] })).toContain('self_intersecting');
    expect(boundaryProblems({ type: 'Polygon', coordinates: [[[0, 0], [200, 0], [200, 1], [0, 0]]] })).toContain('out_of_range');
    expect(boundaryProblems({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [2, 0], [0, 0]]] })).toContain('zero_area');
  });

  it('contains points inside, on the edge, and not outside or in a hole', () => {
    const ring = (b: Boundary) => (b.coordinates as [number, number][][])[0]!;
    const withHole: Boundary = { type: 'Polygon', coordinates: [ring(square(0, 0, 10)), ring(square(4, 4, 2))] };
    expect(pointInBoundary(withHole, { lng: 1, lat: 1 })).toBe(true);
    expect(pointInBoundary(withHole, { lng: 0, lat: 5 })).toBe(true); // on the outer edge
    expect(pointInBoundary(withHole, { lng: 5, lat: 5 })).toBe(false); // in the hole
    expect(pointInBoundary(withHole, { lng: 11, lat: 5 })).toBe(false);
  });

  it('every point inside a square and only those are contained (property)', () => {
    // Grid points never exactly on an edge (edge points count as inside by design, tested above).
    const coord = fc.integer({ min: -2000, max: 3000 }).map((i) => (i + 0.5) / 1000);
    fc.assert(fc.property(coord, coord, (lng, lat) => {
      const inside = lng >= 0 && lng <= 1 && lat >= 0 && lat <= 1;
      expect(pointInBoundary(square(0, 0, 1), { lng, lat })).toBe(inside);
    }));
  });

  it('detects overlap, containment and mere touching', () => {
    expect(boundariesOverlap(square(0, 0, 2), square(1, 1, 2))).toBe(true);
    expect(boundariesOverlap(square(0, 0, 4), square(1, 1, 1))).toBe(true); // contained
    expect(boundariesOverlap(square(1, 1, 1), square(0, 0, 4))).toBe(true);
    expect(boundariesOverlap(square(0, 0, 1), square(1, 0, 1))).toBe(false); // shared edge
    expect(boundariesOverlap(square(0, 0, 1), square(5, 5, 1))).toBe(false);
  });

  it('computes bounding box and area', () => {
    expect(bboxOf(square(36.7, -1.3, 0.01))).toMatchObject({ minLng: 36.7, minLat: -1.3 });
    // 0.01° × 0.01° near the equator ≈ 1.106 km × 1.113 km
    expect(areaKm2(square(36.7, -1.3, 0.01))).toBeCloseTo(1.23, 1);
  });
});
