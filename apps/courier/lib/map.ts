import type { DeliveryContext } from '@djafat/sdk';
import type { GeoPoint } from './geo';
import type { StepNumber } from './steps';

/**
 * FEAT-033 (SPEC-033-04 R5, FEAT-033-Q16): the delivery's map, drawn by the app itself — the
 * OpenStreetMap tiles (256 px images, Web Mercator) and the known points, framed to show them
 * all. The same drawing on a phone and in the browser version; no map package, nothing loaded
 * from a CDN. Pure: `DeliveryMap` lays out what this computes.
 */

export const TILE_SIZE = 256;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 18;
/** The closest a framed view goes: the street and its neighbours. */
const FIT_MAX_ZOOM = 17;
/** One point alone: a few streets around it. */
const SINGLE_POINT_ZOOM = 16;
/** Room kept around the points so a marker (40 px at most) never touches the edge. */
const MARGIN = 26;

export type MapPointKind = 'restaurant' | 'customer' | 'courier';

export interface MapPoint extends GeoPoint {
  readonly kind: MapPointKind;
  /** The stop in progress, drawn larger (R5). */
  readonly current: boolean;
}

/** R5: the known points — the restaurant, the customer, the courier's last position. */
export function mapPoints(
  context: DeliveryContext | undefined,
  step: StepNumber,
  position: GeoPoint | null,
): readonly MapPoint[] {
  const points: MapPoint[] = [];
  if (context?.pickup) points.push({ ...context.pickup, kind: 'restaurant', current: step <= 2 });
  if (context?.dropoff) points.push({ ...context.dropoff, kind: 'customer', current: step >= 3 });
  if (position)
    points.push({ lat: position.lat, lng: position.lng, kind: 'courier', current: false });
  return points;
}

interface WorldPx {
  readonly x: number;
  readonly y: number;
}

/** A point in pixels of the whole world drawn at `zoom`. */
export function project(point: GeoPoint, zoom: number): WorldPx {
  const scale = TILE_SIZE * 2 ** zoom;
  const sin = Math.min(0.9999, Math.max(-0.9999, Math.sin((point.lat * Math.PI) / 180)));
  return {
    x: ((point.lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function bounds(points: readonly GeoPoint[], zoom: number) {
  const px = points.map((p) => project(p, zoom));
  const xs = px.map((p) => p.x);
  const ys = px.map((p) => p.y);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

/** The closest zoom that shows every point inside the map, margin kept. */
export function fitZoom(points: readonly GeoPoint[], width: number, height: number): number {
  if (points.length <= 1) return SINGLE_POINT_ZOOM;
  for (let zoom = FIT_MAX_ZOOM; zoom > MIN_ZOOM; zoom -= 1) {
    const b = bounds(points, zoom);
    if (b.maxX - b.minX <= width - 2 * MARGIN && b.maxY - b.minY <= height - 2 * MARGIN) {
      return zoom;
    }
  }
  return MIN_ZOOM;
}

export interface MapView {
  readonly zoom: number;
  /** The map's top-left corner, in world pixels at `zoom`. */
  readonly origin: WorldPx;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
}

/**
 * The framed view, moved by `zoomShift` steps of « Rapprocher » (+1) and « Éloigner » (−1): closer
 * than the frame, the view centres on the stop in progress; otherwise on the middle of the points.
 * Null without any point (R5: no map, the address is enough).
 */
export function mapView(
  points: readonly MapPoint[],
  width: number,
  height: number,
  zoomShift: number,
): MapView | null {
  if (points.length === 0 || width <= 0 || height <= 0) return null;
  const zoom = Math.min(
    MAX_ZOOM,
    Math.max(MIN_ZOOM, fitZoom(points, width, height) + Math.round(zoomShift)),
  );
  const focus = zoomShift > 0 ? points.find((p) => p.current) : undefined;
  let centre: WorldPx;
  if (focus) {
    centre = project(focus, zoom);
  } else {
    const b = bounds(points, zoom);
    centre = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  }
  return {
    zoom,
    origin: { x: Math.round(centre.x - width / 2), y: Math.round(centre.y - height / 2) },
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
  };
}

export interface Tile {
  readonly key: string;
  readonly url: string;
  readonly left: number;
  readonly top: number;
}

/** The OpenStreetMap tiles that cover the map, placed from its top-left corner. */
export function visibleTiles(view: MapView, width: number, height: number): readonly Tile[] {
  const count = 2 ** view.zoom;
  const tiles: Tile[] = [];
  const firstX = Math.floor(view.origin.x / TILE_SIZE);
  const lastX = Math.floor((view.origin.x + width - 1) / TILE_SIZE);
  const firstY = Math.floor(view.origin.y / TILE_SIZE);
  const lastY = Math.floor((view.origin.y + height - 1) / TILE_SIZE);
  for (let y = firstY; y <= lastY; y += 1) {
    if (y < 0 || y >= count) continue;
    for (let x = firstX; x <= lastX; x += 1) {
      const wrapped = ((x % count) + count) % count;
      tiles.push({
        key: `${view.zoom}/${x}/${y}`,
        url: `https://tile.openstreetmap.org/${view.zoom}/${wrapped}/${y}.png`,
        left: x * TILE_SIZE - view.origin.x,
        top: y * TILE_SIZE - view.origin.y,
      });
    }
  }
  return tiles;
}

/** Where a point falls on the map, in pixels from its top-left corner. */
export function placeOnMap(point: GeoPoint, view: MapView): { left: number; top: number } {
  const world = project(point, view.zoom);
  return { left: world.x - view.origin.x, top: world.y - view.origin.y };
}
