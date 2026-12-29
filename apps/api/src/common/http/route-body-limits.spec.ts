import { describe, expect, it } from 'vitest';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { z } from 'zod';
import { PhoneOrderSchema } from '../../modules/admin/dto/phone-order.schema';
import { AddCartItemSchema, UpdateCartItemSchema } from '../../modules/carts/dto/cart-item.schema';
import { CreateOptionGroupSchema } from '../../modules/catalog/dto/product-management.schema';
import { ReplaceRestaurantHoursSchema } from '../../modules/catalog/dto/restaurant-hours.schema';
import { UpdateLocationSchema } from '../../modules/couriers/dto/update-location.schema';
import { ROUTE_BODY_LIMITS, registerRouteBodyLimits } from './route-body-limits';

/** The process-wide limit set in `main.ts` (`FastifyAdapter({ bodyLimit })`). */
const GLOBAL_BODY_LIMIT = 1_048_576;

interface FakeRoute {
  method: string | string[];
  url: string;
  bodyLimit?: number;
}

/** A Fastify instance reduced to what `registerRouteBodyLimits` touches: its `onRoute` hook. */
function fakeApp() {
  const hooks: Array<(route: FakeRoute) => void> = [];
  const app = {
    getHttpAdapter: () => ({
      getInstance: () => ({
        addHook: (name: string, hook: (route: FakeRoute) => void) => {
          if (name === 'onRoute') hooks.push(hook);
        },
      }),
    }),
  } as unknown as NestFastifyApplication;
  /** What Fastify does when a route is declared: run every `onRoute` hook on it. */
  const declare = (route: FakeRoute): FakeRoute => {
    for (const hook of hooks) hook(route);
    return route;
  };
  return { app, declare, hooks };
}

const keyOf = (l: { method: string | readonly string[]; url: string }) =>
  `${String(l.method)} ${l.url}`;

describe('registerRouteBodyLimits — the hook', () => {
  it('gives each listed route its own body limit', () => {
    const { app, declare, hooks } = fakeApp();
    registerRouteBodyLimits(app);
    expect(hooks).toHaveLength(1);

    for (const limit of ROUTE_BODY_LIMITS) {
      expect(declare({ method: limit.method, url: limit.url }).bodyLimit, keyOf(limit)).toBe(
        limit.bytes,
      );
    }
  });

  it('leaves every other route on the global limit', () => {
    const { app, declare } = fakeApp();
    registerRouteBodyLimits(app);

    const others: FakeRoute[] = [
      { method: 'POST', url: '/v1/orders' },
      { method: 'POST', url: '/v1/carts/quote' },
      { method: 'POST', url: '/v1/products/:id/photo' }, // a 5 MB upload route: must never be capped here
      { method: 'POST', url: '/v1/restaurants/:restaurantId/products' },
      { method: 'POST', url: '/v1/auth/otp/request' },
      // A listed URL under another method is another route.
      { method: 'GET', url: '/v1/restaurants/me/hours' },
      { method: 'DELETE', url: '/v1/carts/items/:itemId' },
      { method: 'PUT', url: '/v1/admin/phone-orders' },
      // Same path, parameter spelled differently: not the route that was measured.
      { method: 'PATCH', url: '/v1/carts/items/:id' },
    ];
    for (const route of others) {
      expect(declare(route).bodyLimit, keyOf(route)).toBeUndefined();
    }
  });

  it('honours a route Fastify registers for several methods', () => {
    const { app, declare } = fakeApp();
    registerRouteBodyLimits(app, [{ method: 'PUT', url: '/x', bytes: 123 }]);

    expect(declare({ method: ['PUT', 'PATCH'], url: '/x' }).bodyLimit).toBe(123);
    expect(declare({ method: ['GET', 'HEAD'], url: '/x' }).bodyLimit).toBeUndefined();
  });

  it('takes the limits it is given, not only the built-in table', () => {
    const { app, declare } = fakeApp();
    registerRouteBodyLimits(app, [{ method: 'POST', url: '/custom', bytes: 42 }]);

    expect(declare({ method: 'POST', url: '/custom' }).bodyLimit).toBe(42);
    expect(declare({ method: 'POST', url: '/v1/carts/items' }).bodyLimit).toBeUndefined();
  });
});

describe('ROUTE_BODY_LIMITS — the table', () => {
  it('names each route once, in the form Fastify registers it', () => {
    const keys = ROUTE_BODY_LIMITS.map(keyOf);
    expect(new Set(keys).size).toBe(keys.length);
    for (const limit of ROUTE_BODY_LIMITS) {
      expect(limit.url, keyOf(limit)).toMatch(/^\/v1\/[A-Za-z\-/:]+$/);
      expect(['POST', 'PUT', 'PATCH']).toContain(limit.method);
    }
  });

  it('only ever lowers the limit, to a whole number of KiB', () => {
    for (const limit of ROUTE_BODY_LIMITS) {
      expect(limit.bytes, keyOf(limit)).toBeGreaterThan(0);
      expect(limit.bytes, keyOf(limit)).toBeLessThan(GLOBAL_BODY_LIMIT);
      expect(limit.bytes % 1024, keyOf(limit)).toBe(0);
    }
  });
});

/**
 * The cap of a route must never refuse a request the contract allows. The
 * rule written next to the table is `cap >= 2 x the largest legitimate body`,
 * and that body is recomputed HERE from the real schemas: the builders below
 * fill every array and string to its maximum, the schema must accept that body,
 * and must refuse it as soon as any single dimension grows by one. So a contract
 * that grows fails this spec, rather than silently refusing legitimate requests
 * at the HTTP layer.
 */

const UUID = '3b6f1d3e-0c11-4c5e-9a53-1c2d3e4f5a6b';
/** n UTF-16 units that cost 3 bytes in UTF-8, and 6 once a client writes them as `\uXXXX`. */
const wide = (n: number) => '€'.repeat(n);
/** The longest renderings JSON.stringify gives a double (negative: 24 characters). */
const LONG_NEGATIVE = -1.2345678901234567e-123;
const LONG_POSITIVE = 1.2345678901234567e-123;

/**
 * Size of the JSON text of `body` as the most verbose client would send it
 * (some libraries escape every non-ASCII unit as `\uXXXX`: 6 bytes per unit).
 */
function worstCaseBytes(body: unknown): number {
  const text = JSON.stringify(body).replace(
    /[\u0080-\uffff]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  return Buffer.byteLength(text);
}

interface Worst {
  readonly schema: z.ZodTypeAny;
  /** Each dimension of the contract at its maximum. */
  readonly max: Readonly<Record<string, number>>;
  /** The body with every dimension at `d`. */
  readonly build: (d: Record<string, number>) => unknown;
}

/** Keeps each builder typed by its own dimensions, then erases them for the table below. */
function worst<D extends Record<string, number>>(def: {
  schema: z.ZodTypeAny;
  max: D;
  build: (d: D) => unknown;
}): Worst {
  return { schema: def.schema, max: def.max, build: (d) => def.build(d as D) };
}

const phoneOrder = worst({
  schema: PhoneOrderSchema,
  max: {
    items: 30,
    optionIds: 50,
    name: 120,
    quartier: 200,
    landmark: 500,
    street: 200,
    instructions: 500,
    providerCode: 40,
    transactionRef: 80,
  },
  build: (d) => ({
    // A number as an operator types it: the schema has no length of its own for it.
    customerPhone: '+235 66 00 00 01',
    customerName: wide(d.name),
    items: Array.from({ length: d.items }, () => ({
      productId: UUID,
      quantity: 99,
      selectedOptionIds: Array.from({ length: d.optionIds }, () => UUID),
    })),
    address: {
      quartier: wide(d.quartier),
      landmark: wide(d.landmark),
      street: wide(d.street),
      instructions: wide(d.instructions),
      coordinates: { lat: LONG_NEGATIVE, lng: LONG_NEGATIVE },
    },
    payment: {
      method: 'wallet',
      providerCode: wide(d.providerCode),
      transactionRef: wide(d.transactionRef),
    },
  }),
});

const optionGroup = worst({
  schema: CreateOptionGroupSchema,
  max: { options: 20, groupName: 80, optionName: 60 },
  build: (d) => ({
    name: wide(d.groupName),
    selectionType: 'multiple',
    minSelections: 20,
    maxSelections: 20,
    isRequired: true,
    options: Array.from({ length: d.options }, () => ({
      name: wide(d.optionName),
      // int64's lowest value: the column's own range. The schema has no length for it,
      // but nothing above 20 characters can be stored.
      priceDeltaMinor: '-9223372036854775808',
    })),
  }),
});

const hours = worst({
  schema: ReplaceRestaurantHoursSchema,
  max: { windows: 21 },
  build: (d) => ({
    hours: Array.from({ length: d.windows }, () => ({
      weekday: 6,
      opensMinutes: 1439,
      closesMinutes: 1439,
    })),
  }),
});

const location = worst({
  schema: UpdateLocationSchema,
  max: { points: 20 },
  build: (d) =>
    Array.from({ length: d.points }, () => ({
      lat: LONG_NEGATIVE,
      lng: LONG_NEGATIVE,
      accuracyM: LONG_POSITIVE,
      heading: LONG_NEGATIVE,
      speedMps: LONG_POSITIVE,
      timestamp: '2026-12-29T01:56:00.000Z',
    })),
});

const addCartItem = worst({
  schema: AddCartItemSchema,
  max: { optionIds: 50 },
  build: (d) => ({
    productId: UUID,
    quantity: 99,
    selectedOptionIds: Array.from({ length: d.optionIds }, () => UUID),
    replaceCart: true,
  }),
});

const updateCartItem = worst({
  schema: UpdateCartItemSchema,
  max: { optionIds: 50 },
  build: (d) => ({
    quantity: 99,
    selectedOptionIds: Array.from({ length: d.optionIds }, () => UUID),
  }),
});

/** Keyed like the table, so a route added there without a proof here fails the first test. */
const WORST: Record<string, Worst> = {
  'POST /v1/admin/phone-orders': phoneOrder,
  'POST /v1/products/:id/option-groups': optionGroup,
  'PUT /v1/restaurants/me/hours': hours,
  'POST /v1/couriers/me/location': location,
  'POST /v1/carts/items': addCartItem,
  'PATCH /v1/carts/items/:itemId': updateCartItem,
};

describe('ROUTE_BODY_LIMITS — a cap never refuses what the contract allows', () => {
  it('has a worst-case body for every capped route, and only for those', () => {
    expect(Object.keys(WORST).sort()).toEqual(ROUTE_BODY_LIMITS.map(keyOf).sort());
  });

  for (const limit of ROUTE_BODY_LIMITS) {
    const key = keyOf(limit);
    const worst = WORST[key];
    if (!worst) continue; // reported by the test above

    describe(key, () => {
      it('the largest body the contract allows is accepted by the schema', () => {
        const result = worst.schema.safeParse(worst.build(worst.max));
        expect(result.success, JSON.stringify(result.success ? '' : result.error.issues)).toBe(
          true,
        );
      });

      it.each(Object.keys(worst.max))(
        'and it is the largest: one more %s is refused (else grow this builder and the cap)',
        (dimension) => {
          const grown = { ...worst.max, [dimension]: worst.max[dimension]! + 1 };
          expect(worst.schema.safeParse(worst.build(grown)).success).toBe(false);
        },
      );

      it('the cap is at least twice that body, written the most verbose way', () => {
        const bytes = worstCaseBytes(worst.build(worst.max));
        expect(
          limit.bytes,
          `${key}: largest legitimate body ${bytes} B, cap ${limit.bytes} B`,
        ).toBeGreaterThanOrEqual(2 * bytes);
      });
    });
  }
});
