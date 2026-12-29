import 'reflect-metadata';
import { request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { z } from 'zod';
import { isNightInNdjamena } from '@djafat/core';
import { UuidSchema } from '@djafat/validation';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { ROUTE_BODY_LIMITS } from '../src/common/http/route-body-limits';
import { ZodValidationPipe } from '../src/common/validation/zod-validation.pipe';
import { PrismaService } from '../src/infra/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { mockOtpKey } from '../src/modules/auth/providers/mock-otp-delivery.provider';
import { PhoneOrderSchema } from '../src/modules/admin/dto/phone-order.schema';
import { AddCartItemSchema, UpdateCartItemSchema } from '../src/modules/carts/dto/cart-item.schema';
import { CreateOptionGroupSchema } from '../src/modules/catalog/dto/product-management.schema';
import { ReplaceRestaurantHoursSchema } from '../src/modules/catalog/dto/restaurant-hours.schema';
import { UpdateLocationSchema } from '../src/modules/couriers/dto/update-location.schema';
import { listenOnLoopback } from './listen-on-loopback';

/**
 * B-102 — a large request must not cost more to REFUSE than it costs the
 * caller to SEND (real Postgres + Redis, real HTTP; `pnpm infra:up`,
 * migrations applied, `pnpm db:seed` run first — see test/README.md).
 *
 * The incident this guards: on six authenticated routes that validate an
 * array, one ~1 MiB body of ~524 000 elements made zod 3 build ~524 000 issues
 * (it validates every element of an array that is already too long), blocked
 * the event loop for seconds, and made the exception filter answer a ~35 MB
 * 422. Two protections now act BEFORE that cost, and this suite shows where
 * each one acts, route by route:
 *
 *   1. the body cap (`route-body-limits.ts`): Fastify refuses a body that
 *      announces more than the route's cap with 413, before reading it, hence
 *      before the guards, the pipe and zod;
 *   2. the array guard (`boundedArray`): a body under the cap whose array is
 *      longer than the contract allows is refused by the schema with ONE issue,
 *      without looking at any element.
 *
 * `B102_METRICS=1` prints one `B102_METRICS {...}` line per load scenario
 * (time, CPU, event-loop stall, heap, issues, response size, where it was
 * refused); `NODE_OPTIONS=--expose-gc` makes the memory baseline cleaner.
 * Neither changes an assertion: the load tests assert COUNTS, never durations.
 */

const GLOBAL_BODY_LIMIT = 1_048_576; // main.ts: FastifyAdapter({ bodyLimit })
const KIB = 1024;
const MIB = 1024 * 1024;
const UUID = '3b6f1d3e-0c11-4c5e-9a53-1c2d3e4f5a6b';
/** Elements of the "ordinary" oversized array: 3 000 x 2 bytes, well under every route's cap. */
const ORDINARY = 3_000;

let app: NestFastifyApplication;
let prisma: PrismaService;
let redis: RedisService;
let server: Server;

/** Everything the tests learn in `beforeAll`, read lazily by the case table below. */
const state = {
  customer: '',
  courier: '',
  owner: '',
  admin: '',
  productId: '',
  /** A throwaway product that only the option-group tests write to (a required group on the seeded dish would break its orders). */
  optionProductId: '',
  familialId: '',
  itemId: '',
  restaurantId: '',
};

/** Every route Fastify registered, with the body limit it ended up with. */
const registered: Array<{ route: string; bodyLimit: number | undefined }> = [];

/** How far a request got into validation: counted, so the tests never depend on timing. */
const counts = { pipe: 0, objects: 0, strings: 0 };
const resetCounts = () => {
  counts.pipe = 0;
  counts.objects = 0;
  counts.strings = 0;
};
const restoreCounters: Array<() => void> = [];

/**
 * zod is loaded TWICE in this process: as ESM by the application's own schemas
 * (`z`, above) and as CJS by the workspace package `@djafat/validation`, whose
 * `UuidSchema` is the element of the cart routes' arrays. Both are counted, or
 * those elements could be parsed without the counters ever seeing it.
 */
function zodInstances(): Array<typeof z> {
  const fromApi = createRequire(join(__dirname, 'x.js'));
  const fromValidation = createRequire(fromApi.resolve('@djafat/validation'));
  const cjs = fromValidation('zod') as typeof z;
  return cjs.ZodString === z.ZodString ? [z] : [z, cjs];
}

function countCalls(proto: object, method: string, key: keyof typeof counts) {
  const target = proto as Record<string, (...args: unknown[]) => unknown>;
  const original = target[method]!;
  target[method] = function (this: unknown, ...args: unknown[]) {
    counts[key] += 1;
    return original.apply(this, args);
  };
  restoreCounters.push(() => {
    target[method] = original;
  });
}

interface LoginResult {
  access: string;
  user: { id: string };
}

async function loginViaOtp(phone: string): Promise<LoginResult> {
  await request(server).post('/v1/auth/otp/request').send({ phone, purpose: 'login' }).expect(202);
  const code = await redis.client.get(mockOtpKey(phone));
  if (!code)
    throw new Error(`No mock OTP code found for ${phone} — did MockOtpDeliveryProvider run?`);
  const res = await request(server)
    .post('/v1/auth/otp/verify')
    .send({ phone, code, purpose: 'login' })
    .expect(200);
  return res.body as LoginResult;
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  // The same body limit as main.ts, spelled out: the cap of each route is "below this".
  app = moduleRef.createNestApplication<NestFastifyApplication>(
    new FastifyAdapter({ bodyLimit: GLOBAL_BODY_LIMIT }),
  );
  configureApp(app);
  // Registered AFTER configureApp, so it sees each route's final limit.
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRoute', (route) => {
      registered.push({
        route: `${String(route.method)} ${route.url}`,
        bodyLimit: route.bodyLimit,
      });
    });
  server = await listenOnLoopback(app);
  prisma = app.get(PrismaService);
  redis = app.get(RedisService);

  countCalls(ZodValidationPipe.prototype, 'transform', 'pipe');
  for (const instance of zodInstances()) {
    countCalls(instance.ZodObject.prototype, '_parse', 'objects');
    countCalls(instance.ZodString.prototype, '_parse', 'strings');
  }

  const restaurant = await prisma.restaurant.findFirstOrThrow({ where: { slug: 'chez-fatime' } });
  const poulet = await prisma.product.findFirstOrThrow({
    where: { restaurantId: restaurant.id, name: 'Poulet braisé' },
  });
  const portion = await prisma.productOptionGroup.findFirstOrThrow({
    where: { productId: poulet.id, name: 'Portion' },
  });
  const familial = await prisma.productOption.findFirstOrThrow({
    where: { optionGroupId: portion.id, name: 'Familial' },
  });
  state.restaurantId = restaurant.id;
  state.productId = poulet.id;
  state.familialId = familial.id;

  const freshPhone = `+2356600${Math.floor(1000 + Math.random() * 8999)}`;
  state.customer = (await loginViaOtp(freshPhone)).access;
  state.courier = (await loginViaOtp('+23566000002')).access; // seeded, role courier
  state.owner = (await loginViaOtp('+23566000003')).access; // seeded, owns chez-fatime
  state.admin = (await loginViaOtp('+23566000007')).access; // seeded, role admin

  const created = await request(server)
    .post(`/v1/restaurants/${state.restaurantId}/products`)
    .set('Authorization', `Bearer ${state.owner}`)
    .send({ name: `B102 produit ${randomUUID().slice(0, 8)}`, priceMinor: '2500' })
    .expect(201);
  state.optionProductId = (created.body as { id: string }).id;
});

afterAll(async () => {
  for (const restore of restoreCounters) restore();
  if (state.optionProductId) {
    // The throwaway product and what the tests put on it: options first, no cascade.
    const groups = await prisma.productOptionGroup.findMany({
      where: { productId: state.optionProductId },
      select: { id: true },
    });
    const ids = groups.map((g) => g.id);
    await prisma.productOption.deleteMany({ where: { optionGroupId: { in: ids } } });
    await prisma.productOptionGroup.deleteMany({ where: { id: { in: ids } } });
    await prisma.product.delete({ where: { id: state.optionProductId } });
  }
  await app?.close();
});

/** The fresh customer's cart line, needed by the PATCH route; created once, after the per-test reset. */
beforeEach(async () => {
  if (state.itemId) return;
  const added = await request(server)
    .post('/v1/carts/items')
    .set('Authorization', `Bearer ${state.customer}`)
    .send({ productId: state.productId, quantity: 1, selectedOptionIds: [state.familialId] })
    .expect(201);
  state.itemId = (added.body as { cart: { items: Array<{ id: string }> } }).cart.items[0]!.id;
});

// ---------------------------------------------------------------------------
// The six routes
// ---------------------------------------------------------------------------

/** `[1,1,…,1]`: `n` elements, each invalid for every schema below — the cheapest array of any length. */
const ones = (n: number) => `[${'1,'.repeat(n - 1)}1]`;
const elements = (n: number, element: string) => `[${Array(n).fill(element).join(',')}]`;

interface RouteCase {
  /** As in `ROUTE_BODY_LIMITS`. */
  readonly key: string;
  readonly method: 'post' | 'put' | 'patch';
  readonly url: () => string;
  readonly schema: z.ZodTypeAny;
  /** The bearer of an actor the route admits / of an authenticated actor it does not. */
  readonly actor: () => string;
  readonly intruder: () => string;
  readonly headers: () => Record<string, string>;
  /** The contract's ceiling and where the refusal is reported. */
  readonly max: number;
  readonly arrayPath: string;
  /** JSON text of a request whose array is `array`; everything else is valid. */
  readonly withArray: (array: string) => string;
  /** JSON text of an array of `n` elements that are each valid (to prove the ceiling itself). */
  readonly validElements: (n: number) => string;
  readonly valid: () => unknown;
  readonly wrongType: string;
  readonly accepted: (res: request.Response) => void;
}

const customer = () => state.customer;
const courier = () => state.courier;
const noHeaders = () => ({});

const CASES: readonly RouteCase[] = [
  {
    key: 'POST /v1/carts/items',
    method: 'post',
    url: () => '/v1/carts/items',
    schema: AddCartItemSchema,
    actor: customer,
    intruder: courier,
    headers: noHeaders,
    max: 50,
    arrayPath: 'selectedOptionIds',
    withArray: (a) => `{"productId":"${UUID}","quantity":1,"selectedOptionIds":${a}}`,
    validElements: (n) => elements(n, `"${UUID}"`),
    valid: () => ({
      productId: state.productId,
      quantity: 2,
      selectedOptionIds: [state.familialId],
    }),
    wrongType: '{"productId":"not-a-uuid","quantity":1}',
    accepted: (res) => {
      expect(res.status).toBe(201);
      expect((res.body as { cart: { items: unknown[] } }).cart.items.length).toBeGreaterThan(0);
    },
  },
  {
    key: 'PATCH /v1/carts/items/:itemId',
    method: 'patch',
    url: () => `/v1/carts/items/${state.itemId}`,
    schema: UpdateCartItemSchema,
    actor: customer,
    intruder: courier,
    headers: noHeaders,
    max: 50,
    arrayPath: 'selectedOptionIds',
    withArray: (a) => `{"selectedOptionIds":${a}}`,
    validElements: (n) => elements(n, `"${UUID}"`),
    valid: () => ({ quantity: 3 }),
    wrongType: '{"quantity":"many"}',
    accepted: (res) => {
      expect(res.status).toBe(200);
      expect((res.body as { cart: { items: unknown[] } }).cart.items.length).toBeGreaterThan(0);
    },
  },
  {
    key: 'POST /v1/products/:id/option-groups',
    method: 'post',
    url: () => `/v1/products/${state.optionProductId}/option-groups`,
    schema: CreateOptionGroupSchema,
    actor: () => state.owner,
    intruder: customer,
    headers: noHeaders,
    max: 20,
    arrayPath: 'options',
    withArray: (a) =>
      `{"name":"B102-x","selectionType":"multiple","minSelections":0,"maxSelections":1,"isRequired":false,"options":${a}}`,
    validElements: (n) => elements(n, '{"name":"Taille","priceDeltaMinor":"0"}'),
    valid: () => ({
      name: `B102-${randomUUID().slice(0, 8)}`,
      selectionType: 'single',
      minSelections: 1,
      maxSelections: 1,
      isRequired: true,
      options: [
        { name: 'Petit', priceDeltaMinor: '-500' },
        { name: 'Grand', priceDeltaMinor: '500' },
      ],
    }),
    wrongType: '{"name":123}',
    accepted: (res) => {
      expect(res.status).toBe(201);
    },
  },
  {
    key: 'PUT /v1/restaurants/me/hours',
    method: 'put',
    url: () => '/v1/restaurants/me/hours',
    schema: ReplaceRestaurantHoursSchema,
    actor: () => state.owner,
    intruder: customer,
    headers: noHeaders,
    max: 21,
    arrayPath: 'hours',
    withArray: (a) => `{"hours":${a}}`,
    validElements: (n) => elements(n, '{"weekday":1,"opensMinutes":480,"closesMinutes":1320}'),
    // Overwritten by the test itself with the CURRENT hours (see `currentHours`).
    valid: () => ({ hours: [] }),
    wrongType: '{"hours":"monday"}',
    accepted: (res) => {
      expect(res.status).toBe(200);
    },
  },
  {
    key: 'POST /v1/couriers/me/location',
    method: 'post',
    url: () => '/v1/couriers/me/location',
    schema: UpdateLocationSchema,
    actor: courier,
    intruder: customer,
    headers: noHeaders,
    max: 20,
    arrayPath: '',
    withArray: (a) => a,
    validElements: (n) => elements(n, '{"lat":12.11,"lng":15.05}'),
    valid: () => ({ lat: 12.11, lng: 15.05, accuracyM: 10 }),
    wrongType: '{"lat":"north","lng":15}',
    accepted: (res) => {
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ status: 'ok', pointsAccepted: 1 });
    },
  },
  {
    key: 'POST /v1/admin/phone-orders',
    method: 'post',
    url: () => '/v1/admin/phone-orders',
    schema: PhoneOrderSchema,
    actor: () => state.admin,
    intruder: customer,
    headers: () => ({ 'idempotency-key': randomUUID() }),
    max: 30,
    arrayPath: 'items',
    withArray: (a) =>
      `{"customerPhone":"+23566000001","items":${a},"address":{"quartier":"Klemat","landmark":"Pres du marche"}}`,
    validElements: (n) => elements(n, `{"productId":"${UUID}","quantity":1}`),
    valid: () => ({
      customerPhone: `+2356600${Math.floor(1000 + Math.random() * 8999)}`,
      customerName: 'Client B-102',
      items: [{ productId: state.productId, quantity: 1, selectedOptionIds: [state.familialId] }],
      address: { quartier: 'Klemat', landmark: 'Pres du marche' },
    }),
    wrongType: '{"customerPhone":"+23566000001","items":"one"}',
    accepted: (res) => {
      // A new customer is refused cash on delivery at night (22:00-06:00 in N'Djamena), whatever the
      // body: that 409 comes from the order logic AFTER validation, so it still proves the request
      // was accepted by the schema. By day the order is created.
      if (isNightInNdjamena(new Date())) {
        expect(res.status, JSON.stringify(res.body)).toBe(409);
        expect((res.body as { error: { code: string } }).error.code).toBe(
          'PAYMENT_METHOD_UNAVAILABLE',
        );
      } else {
        expect(res.status, JSON.stringify(res.body)).toBe(201);
        expect((res.body as { order: { id: string } }).order.id).toBeTruthy();
      }
    },
  },
];

const capOf = (c: RouteCase): number => {
  const limit = ROUTE_BODY_LIMITS.find((l) => `${l.method} ${l.url}` === c.key);
  if (!limit) throw new Error(`${c.key} is not in ROUTE_BODY_LIMITS`);
  return limit.bytes;
};

/** A body with an oversized array of invalid elements that weighs `bytes` or a little more. */
const bodyOfAtLeast = (c: RouteCase, bytes: number): string => {
  const base = Buffer.byteLength(c.withArray(ones(1)));
  return c.withArray(ones(Math.ceil((bytes - base) / 2) + 2));
};

/** The largest oversized-array body the process-wide limit still lets through. */
const largestUnderGlobalLimit = (c: RouteCase): { text: string; elements: number } => {
  const base = Buffer.byteLength(c.withArray(ones(1)));
  const n = 1 + Math.floor((GLOBAL_BODY_LIMIT - base) / 2);
  return { text: c.withArray(ones(n)), elements: n };
};

function send(c: RouteCase, text: string | undefined, bearer: string | null = c.actor()) {
  let req = request(server)[c.method](c.url()).set('content-type', 'application/json');
  for (const [name, value] of Object.entries(c.headers())) req = req.set(name, value);
  if (bearer) req = req.set('Authorization', `Bearer ${bearer}`);
  return text === undefined ? req.send() : req.send(text);
}

/** Straight into Fastify's lifecycle, without a socket (see the load scenario). */
function inject(c: RouteCase, payload: string, bearer: string | null = c.actor()) {
  return app
    .getHttpAdapter()
    .getInstance()
    .inject({
      method: c.method.toUpperCase() as 'POST' | 'PUT' | 'PATCH',
      url: c.url(),
      headers: {
        'content-type': 'application/json',
        ...c.headers(),
        ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
      },
      payload,
    });
}

const errorOf = (res: request.Response) =>
  (
    res.body as {
      error: { code: string; message: string; traceId: string; details?: unknown };
    }
  ).error;

/** The restaurant's current hours, to put back exactly what the test replaced. */
async function currentHours() {
  const rows = await prisma.restaurantHours.findMany({
    where: { restaurantId: state.restaurantId },
    orderBy: [{ weekday: 'asc' }, { opensMinutes: 'asc' }],
  });
  return rows.map((r) => ({
    weekday: r.weekday,
    opensMinutes: r.opensMinutes,
    closesMinutes: r.closesMinutes,
  }));
}

describe('instrumentation', () => {
  it('control: a plain z.array does parse every element, and the counters see it', () => {
    resetCounts();
    z.object({ xs: z.array(z.object({ a: z.number() }).strict()).max(3) }).safeParse({
      xs: Array.from({ length: ORDINARY }, () => 1),
    });
    expect(counts.objects).toBeGreaterThanOrEqual(ORDINARY);

    // The cart routes' element schema comes from the other zod instance (`@djafat/validation`).
    resetCounts();
    z.array(UuidSchema)
      .max(3)
      .safeParse(Array.from({ length: ORDINARY }, () => 1));
    expect(counts.strings).toBeGreaterThanOrEqual(ORDINARY);
  });
});

describe('route registration', () => {
  it('every capped route is a route the application really registers, under that exact name', () => {
    const fastify = app.getHttpAdapter().getInstance();
    for (const limit of ROUTE_BODY_LIMITS) {
      expect(fastify.hasRoute({ method: limit.method, url: limit.url }), limit.url).toBe(true);
    }
  });

  it('only those routes got a body limit: no other endpoint is affected', () => {
    expect(registered.length).toBeGreaterThan(100); // the hook saw the whole application
    const limited = registered.filter((r) => r.bodyLimit !== undefined);
    expect(limited.map((r) => r.route).sort()).toEqual(
      ROUTE_BODY_LIMITS.map((l) => `${l.method} ${l.url}`).sort(),
    );
    for (const limit of ROUTE_BODY_LIMITS) {
      const route = registered.find((r) => r.route === `${limit.method} ${limit.url}`);
      expect(route?.bodyLimit, limit.url).toBe(limit.bytes);
    }
  });
});

describe.each(CASES)('$key', (c) => {
  const cap = capOf(c);

  it('a normal valid request is accepted, as before', async () => {
    if (c.key === 'PUT /v1/restaurants/me/hours') {
      // Replace the week with the week it already is: accepted, and nothing changes.
      const before = await currentHours();
      expect(before.length).toBeGreaterThan(0);
      const res = await send(c, JSON.stringify({ hours: before }));
      c.accepted(res);
      expect(await currentHours()).toEqual(before);
      return;
    }
    const res = await send(c, JSON.stringify(c.valid()));
    c.accepted(res);
  });

  it(`an array over the contract's ${c.max} is refused with ONE error, before its elements are looked at`, async () => {
    resetCounts();
    const res = await send(c, c.withArray(ones(ORDINARY)));

    expect(res.status).toBe(422);
    expect(errorOf(res).code).toBe('VALIDATION_ERROR');
    // One issue: had the elements been validated, there would be 3 000 more, one per element.
    expect(errorOf(res).details).toEqual([
      { path: c.arrayPath, message: `Array must contain at most ${c.max} element(s)` },
    ]);
    expect(counts.pipe).toBe(1); // it did reach validation...
    expect(counts.objects + counts.strings).toBeLessThan(ORDINARY / 100); // ...but no element was parsed
  });

  it(`${c.max + 1} VALID elements are refused just the same: the ceiling is the contract's`, async () => {
    const res = await send(c, c.withArray(c.validElements(c.max + 1)));
    expect(res.status).toBe(422);
    expect(errorOf(res).details).toEqual([
      { path: c.arrayPath, message: `Array must contain at most ${c.max} element(s)` },
    ]);
  });

  it(`a body over the route cap (${cap / KIB} KiB) is refused with 413 before the guards and validation`, async () => {
    resetCounts();
    const res = await send(c, bodyOfAtLeast(c, cap + KIB));

    expect(res.status).toBe(413);
    expect(errorOf(res).message).toMatch(/too large/i);
    expect(errorOf(res).traceId).toBeTruthy(); // the usual envelope
    expect(counts.pipe).toBe(0);
    expect(counts.objects + counts.strings).toBe(0);
  });

  it('a malformed or empty body is a controlled 400, never a 500', async () => {
    resetCounts();
    for (const text of ['{"broken": ', '[1,', undefined]) {
      const res = await send(c, text);
      expect(res.status, String(text)).toBe(400);
      expect(errorOf(res).code).toBe('VALIDATION_ERROR');
    }
    expect(counts.pipe).toBe(0);
  });

  it('a wrongly typed body is refused as before (422)', async () => {
    const res = await send(c, c.wrongType);
    expect(res.status).toBe(422);
    expect(errorOf(res).code).toBe('VALIDATION_ERROR');
  });

  it('without a token it is still 401 — and the oversized array is never validated', async () => {
    resetCounts();
    const res = await send(c, c.withArray(ones(ORDINARY)), null);
    expect(res.status).toBe(401);
    expect(errorOf(res).code).toBe('UNAUTHENTICATED');
    expect(counts.pipe).toBe(0);
  });

  it('an authenticated actor the route does not admit is still 403 — oversized array or not', async () => {
    resetCounts();
    for (const text of [c.withArray(ones(ORDINARY)), JSON.stringify(c.valid())]) {
      const res = await send(c, text, c.intruder());
      expect(res.status).toBe(403);
      expect(errorOf(res).code).toBe('FORBIDDEN');
    }
    expect(counts.pipe).toBe(0);
  });
});

describe('boundaries that are accepted, at the HTTP level', () => {
  it('location: a batch of 20 points (the ceiling) is accepted', async () => {
    const c = CASES.find((x) => x.key === 'POST /v1/couriers/me/location')!;
    const res = await send(c, c.validElements(20));
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ status: 'ok', pointsAccepted: 20 });
  });

  it('option groups: 20 options (the ceiling) are accepted', async () => {
    const c = CASES.find((x) => x.key === 'POST /v1/products/:id/option-groups')!;
    const res = await send(
      c,
      JSON.stringify({
        name: `B102-${randomUUID().slice(0, 8)}`,
        selectionType: 'multiple',
        minSelections: 0,
        maxSelections: 20,
        isRequired: false,
        options: Array.from({ length: 20 }, (_, i) => ({
          name: `Option ${i}`,
          priceDeltaMinor: '0',
        })),
      }),
    );
    expect(res.status).toBe(201);
  });

  it('hours: 21 windows (the ceiling) are accepted, then the real week is put back', async () => {
    const c = CASES.find((x) => x.key === 'PUT /v1/restaurants/me/hours')!;
    const before = await currentHours();
    try {
      const week = Array.from({ length: 7 }, (_, weekday) => [
        { weekday, opensMinutes: 0, closesMinutes: 400 },
        { weekday, opensMinutes: 500, closesMinutes: 900 },
        { weekday, opensMinutes: 1000, closesMinutes: 1439 },
      ]).flat();
      expect(week).toHaveLength(21);
      const res = await send(c, JSON.stringify({ hours: week }));
      expect(res.status).toBe(200);
    } finally {
      const restored = await send(c, JSON.stringify({ hours: before }));
      expect(restored.status).toBe(200);
    }
    expect(await currentHours()).toEqual(before);
  });

  it('phone order: the array inside an item is capped too, at its own path', async () => {
    const c = CASES.find((x) => x.key === 'POST /v1/admin/phone-orders')!;
    const body = `{"customerPhone":"+23566000001","items":[{"productId":"${UUID}","quantity":1,"selectedOptionIds":${ones(ORDINARY)}}],"address":{"quartier":"Klemat","landmark":"Pres du marche"}}`;
    resetCounts();
    const res = await send(c, body);
    expect(res.status).toBe(422);
    expect(errorOf(res).details).toEqual([
      { path: 'items.0.selectedOptionIds', message: 'Array must contain at most 50 element(s)' },
    ]);
    expect(counts.objects + counts.strings).toBeLessThan(ORDINARY / 100);
  });
});

describe('the cap does not depend on the Content-Length header', () => {
  it('a body sent in chunks, with no announced length, is cut at the cap too', async () => {
    const c = CASES.find((x) => x.key === 'POST /v1/couriers/me/location')!;
    resetCounts();

    const answer = await new Promise<string>((resolve) => {
      const req = httpRequest(
        {
          host: '127.0.0.1',
          port: (server.address() as AddressInfo).port,
          method: 'POST',
          path: c.url(),
          headers: {
            'content-type': 'application/json',
            'transfer-encoding': 'chunked',
            authorization: `Bearer ${c.actor()}`,
          },
        },
        (res) => {
          res.resume();
          res.on('end', () => resolve(String(res.statusCode)));
        },
      );
      req.on('error', (e) => resolve(`error ${(e as NodeJS.ErrnoException).code}`));
      req.write('[');
      for (let i = 0; i < 10; i++) req.write('1,'.repeat(1024)); // 10 x 2 KiB: over the 16 KiB cap
      req.end('1]');
    });

    expect(answer).toBe('413');
    expect(counts.pipe).toBe(0);
  });
});

describe('the rest of the API keeps its limit', () => {
  /** The part of the answer that is the same for every request (not the trace id). */
  const envelope = (payload: string) => {
    const { code, message } = (JSON.parse(payload) as { error: { code: string; message: string } })
      .error;
    return { code, message };
  };

  it('an unlisted route still takes a 200 KiB body, and still refuses more than 1 MiB the same way', async () => {
    const inject_ = (payload: string) =>
      app
        .getHttpAdapter()
        .getInstance()
        .inject({
          method: 'POST',
          url: '/v1/carts/quote',
          headers: { 'content-type': 'application/json' },
          payload,
        });

    // No token: the 401 is the proof the body got past the parser (a 413 would come first).
    const accepted = await inject_(JSON.stringify({ pad: 'x'.repeat(200 * KIB) }));
    expect(accepted.statusCode).toBe(401);

    const refused = await inject_(JSON.stringify({ pad: 'x'.repeat(MIB) }));
    expect(refused.statusCode).toBe(413);

    // The per-route refusal is the same answer as the global one: one convention.
    const c = CASES[0]!;
    const perRoute = await inject(c, bodyOfAtLeast(c, capOf(c) + KIB));
    expect(perRoute.statusCode).toBe(413);
    expect(envelope(perRoute.payload)).toEqual(envelope(refused.payload));
  });
});

// ---------------------------------------------------------------------------
// The load scenario
// ---------------------------------------------------------------------------

interface Measured<T> {
  value: T;
  wallMs: number;
  cpuMs: number;
  maxLoopDelayMs: number;
  heapDeltaMb: number;
  rssDeltaMb: number;
}

async function measured<T>(fn: () => Promise<T> | T): Promise<Measured<T>> {
  (globalThis as { gc?: () => void }).gc?.();
  const loop = monitorEventLoopDelay({ resolution: 1 });
  loop.enable();
  // The histogram only counts the gap between two of its own ticks: let it tick once before the work.
  await new Promise((resolve) => setTimeout(resolve, 5));
  const memory = process.memoryUsage();
  const cpu = process.cpuUsage();
  const started = performance.now();
  const value = await fn();
  const wallMs = performance.now() - started;
  const cpuUsed = process.cpuUsage(cpu);
  const after = process.memoryUsage();
  // A stall is only recorded when the timer that was due during it finally fires: let the loop turn.
  await new Promise((resolve) => setTimeout(resolve, 20));
  loop.disable();
  return {
    value,
    wallMs,
    cpuMs: (cpuUsed.user + cpuUsed.system) / 1000,
    maxLoopDelayMs: loop.max / 1e6,
    heapDeltaMb: (after.heapUsed - memory.heapUsed) / MIB,
    rssDeltaMb: (after.rss - memory.rss) / MIB,
  };
}

function report(label: string, data: Record<string, unknown>) {
  if (!process.env['B102_METRICS']) return;
  const round = (v: unknown) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v);
  const line = Object.fromEntries(
    Object.entries({ label, ...data }).map(([k, v]) => [k, round(v)]),
  );
  process.stdout.write(`B102_METRICS ${JSON.stringify(line)}\n`);
}

/** How many issues the answer carries (the 422's `details`), 0 for any other answer. */
function issuesIn(payload: string): number {
  try {
    const details = (JSON.parse(payload) as { error?: { details?: unknown } }).error?.details;
    return Array.isArray(details) ? details.length : 0;
  } catch {
    return 0;
  }
}

/**
 * The scenario that started it: a ~1 MiB body (the process-wide limit) of
 * ~524 000 invalid elements, sent by an authenticated actor with the right
 * role. It goes straight into Fastify's lifecycle (`inject`: same content-type
 * parser, body limit, hooks, guards, pipes and exception filter, but no socket):
 * a server that refuses a megabyte early may reset the connection while the
 * client is still writing (seen 1 time in 12 on Windows), which would make an
 * assertion on the answer flaky, and the socket would add client-side cost to
 * what is measured. The assertions are COUNTS (status, issues, calls); the
 * durations are only reported (`B102_METRICS=1`).
 */
describe('load scenario — one ~1 MiB body of ~524 000 elements', () => {
  it.each(CASES)('$key: refused with 413 before any validation work', async (c) => {
    const { text, elements: n } = largestUnderGlobalLimit(c);
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(GLOBAL_BODY_LIMIT);
    resetCounts();

    const m = await measured(() => inject(c, text));

    report('1MiB-http', {
      route: c.key,
      elements: n,
      bodyBytes: Buffer.byteLength(text),
      status: m.value.statusCode,
      wallMs: m.wallMs,
      cpuMs: m.cpuMs,
      maxLoopDelayMs: m.maxLoopDelayMs,
      heapDeltaMb: m.heapDeltaMb,
      rssDeltaMb: m.rssDeltaMb,
      issues: issuesIn(m.value.payload),
      responseBytes: m.value.payload.length,
      pipeCalls: counts.pipe,
      objectParses: counts.objects,
      stringParses: counts.strings,
    });

    expect(m.value.statusCode).toBe(413);
    expect(m.value.payload.length).toBeLessThan(KIB);
    expect(issuesIn(m.value.payload)).toBe(0);
    expect(counts.pipe).toBe(0);
    expect(counts.objects + counts.strings).toBe(0);
  });

  it.each(CASES)('$key: the largest body still let in costs ONE error', async (c) => {
    const cap = capOf(c);
    const base = Buffer.byteLength(c.withArray(ones(1)));
    const n = 1 + Math.floor((cap - base) / 2);
    const text = c.withArray(ones(n));
    expect(Buffer.byteLength(text)).toBeLessThanOrEqual(cap);
    resetCounts();

    const m = await measured(() => inject(c, text));

    report('at-cap-http', {
      route: c.key,
      elements: n,
      bodyBytes: Buffer.byteLength(text),
      status: m.value.statusCode,
      wallMs: m.wallMs,
      cpuMs: m.cpuMs,
      maxLoopDelayMs: m.maxLoopDelayMs,
      heapDeltaMb: m.heapDeltaMb,
      rssDeltaMb: m.rssDeltaMb,
      issues: issuesIn(m.value.payload),
      responseBytes: m.value.payload.length,
      pipeCalls: counts.pipe,
      objectParses: counts.objects,
      stringParses: counts.strings,
    });

    expect(m.value.statusCode).toBe(422);
    expect(issuesIn(m.value.payload)).toBe(1);
    expect(counts.pipe).toBe(1);
    expect(counts.objects + counts.strings).toBeLessThan(ORDINARY / 100);
  });

  it.each(CASES)('$key: validation alone, fed the whole array, stops at the length', async (c) => {
    // What Fastify would hand to the pipe if no body cap stood in front of it.
    const { text, elements: n } = largestUnderGlobalLimit(c);
    const parsed: unknown = JSON.parse(text);
    resetCounts();

    const m = await measured(() => {
      try {
        new ZodValidationPipe(c.schema).transform(parsed, { type: 'body' });
        return null;
      } catch (e) {
        return e;
      }
    });

    const thrown = m.value as z.ZodError;
    report('1MiB-pipe', {
      route: c.key,
      elements: n,
      wallMs: m.wallMs,
      cpuMs: m.cpuMs,
      maxLoopDelayMs: m.maxLoopDelayMs,
      heapDeltaMb: m.heapDeltaMb,
      rssDeltaMb: m.rssDeltaMb,
      issues: thrown instanceof z.ZodError ? thrown.issues.length : 0,
      pipeCalls: counts.pipe,
      objectParses: counts.objects,
      stringParses: counts.strings,
    });

    expect(thrown).toBeInstanceOf(z.ZodError);
    expect(thrown.issues).toHaveLength(1);
    expect(thrown.issues[0]).toMatchObject({ code: 'too_big', maximum: c.max });
    expect(counts.objects + counts.strings).toBeLessThan(ORDINARY / 100);
  });
});
