import { describe, expect, it } from 'vitest';
import type { DeliveryContext } from '@djafat/sdk';
import {
  MAX_ZOOM,
  mapPoints,
  mapView,
  placeOnMap,
  TILE_SIZE,
  visibleTiles,
  type MapView,
} from './map';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-04 R5: the delivery's map).

const WIDTH = 358;
const HEIGHT = 200;
const RESTAURANT = { lat: 12.1105, lng: 15.0497 };
const CUSTOMER = { lat: 12.1292, lng: 15.0651 };
const PHONE = { lat: 12.1047, lng: 15.0443 };
const context = { pickup: RESTAURANT, dropoff: CUSTOMER } as DeliveryContext;

function inside(view: MapView, point: { lat: number; lng: number }) {
  const at = placeOnMap(point, view);
  return at.left >= 0 && at.left <= WIDTH && at.top >= 0 && at.top <= HEIGHT;
}

describe('SPEC-033-04 — la carte de la livraison', () => {
  it('SPEC-033-04-SC03 — les trois points dans le cadre ; l’arrêt en cours en avant ; pas de carte sans coordonnées', () => {
    const atRestaurant = mapPoints(context, 1, PHONE);
    expect(atRestaurant.map((p) => [p.kind, p.current])).toEqual([
      ['restaurant', true],
      ['customer', false],
      ['courier', false],
    ]);
    const view = mapView(atRestaurant, WIDTH, HEIGHT, 0)!;
    expect(atRestaurant.every((p) => inside(view, p))).toBe(true);

    const atCustomer = mapPoints(context, 3, PHONE);
    expect(atCustomer.map((p) => [p.kind, p.current])).toEqual([
      ['restaurant', false],
      ['customer', true],
      ['courier', false],
    ]);

    // without any coordinate: no map (the address is enough)
    expect(mapPoints({} as DeliveryContext, 1, null)).toEqual([]);
    expect(mapView([], WIDTH, HEIGHT, 0)).toBeNull();
  });

  it('SPEC-033-04 R5 — « Rapprocher » centre sur l’arrêt en cours ; les limites d’échelle', () => {
    const points = mapPoints(context, 3, PHONE);
    const framed = mapView(points, WIDTH, HEIGHT, 0)!;
    const closer = mapView(points, WIDTH, HEIGHT, 1)!;
    expect(closer.zoom).toBe(framed.zoom + 1);
    const customer = placeOnMap(CUSTOMER, closer);
    expect(Math.abs(customer.left - WIDTH / 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(customer.top - HEIGHT / 2)).toBeLessThanOrEqual(1);
    const closest = mapView(points, WIDTH, HEIGHT, 30)!;
    expect([closest.zoom, closest.canZoomIn]).toEqual([MAX_ZOOM, false]);
    expect(mapView(points, WIDTH, HEIGHT, -1)!.zoom).toBe(framed.zoom - 1);
  });

  it('SPEC-033-04 R5 — un seul point : quelques rues autour de lui', () => {
    const view = mapView(
      mapPoints({ dropoff: CUSTOMER } as DeliveryContext, 3, null),
      WIDTH,
      HEIGHT,
      0,
    )!;
    expect(view.zoom).toBe(16);
    expect(inside(view, CUSTOMER)).toBe(true);
  });

  it('SPEC-033-04 R5 — les tuiles d’OpenStreetMap couvrent toute la carte', () => {
    const view = mapView(mapPoints(context, 1, PHONE), WIDTH, HEIGHT, 0)!;
    const tiles = visibleTiles(view, WIDTH, HEIGHT);
    expect(tiles.length).toBeGreaterThanOrEqual(2);
    for (const tile of tiles) {
      expect(tile.url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/);
      expect(tile.left).toBeGreaterThan(-TILE_SIZE);
      expect(tile.left).toBeLessThan(WIDTH);
      expect(tile.top).toBeGreaterThan(-TILE_SIZE);
      expect(tile.top).toBeLessThan(HEIGHT);
    }
    // every pixel of the map falls in a tile
    for (const [x, y] of [
      [0, 0],
      [WIDTH - 1, 0],
      [0, HEIGHT - 1],
      [WIDTH - 1, HEIGHT - 1],
    ] as const) {
      expect(
        tiles.some(
          (t) => x >= t.left && x < t.left + TILE_SIZE && y >= t.top && y < t.top + TILE_SIZE,
        ),
      ).toBe(true);
    }
  });
});
