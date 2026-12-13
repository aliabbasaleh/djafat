/**
 * FEAT-033 (SPEC-033-02 R3, FEAT-033-Q17): distances as the crow flies — the server sends no road
 * distance and the route is out of scope (map only, FEAT-033-Q06). Pure.
 */

export interface GeoPoint {
  readonly lat: number;
  readonly lng: number;
}

const EARTH_RADIUS_M = 6_371_000;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Haversine distance in metres. */
export function distanceM(a: GeoPoint, b: GeoPoint): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * « ≈ 450 m » under a kilometre (rounded to 50 m, never less than 50), else « ≈ 2,4 km » (to the
 * tenth, French decimal comma, « ≈ 3 km » for a round number).
 */
export function formatDistance(metres: number): string {
  const fifty = Math.max(50, Math.round(metres / 50) * 50);
  if (fifty < 1000) return `≈ ${fifty} m`;
  const tenths = Math.round(metres / 100);
  const km = tenths % 10 === 0 ? String(tenths / 10) : `${Math.floor(tenths / 10)},${tenths % 10}`;
  return `≈ ${km} km`;
}
