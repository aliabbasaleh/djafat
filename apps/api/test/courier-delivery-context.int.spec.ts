import 'reflect-metadata';
import type { Server } from 'node:http';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';
import { listenOnLoopback } from './listen-on-loopback';
import { PrismaService } from '../src/infra/prisma/prisma.service';
import { RedisService } from '../src/common/redis/redis.service';
import { mockOtpKey } from '../src/modules/auth/providers/mock-otp-delivery.provider';

/**
 * B-10 (FEAT-033-Q15): `GET /v1/couriers/me/deliveries`' `context.amountToCollect`
 * over a REAL cash-on-delivery order, end to end (real Postgres + Redis, real
 * dispatch) — not a unit-level mock of `getDeliveryContext`. Reuses the exact
 * flow `walking-skeleton.int.spec.ts` already proves (cart -> order -> payment
 * -> confirm -> ready -> dispatch -> accept), with `providerCode: 'cash'`
 * instead of `mock` (no webhook step: `collectedOnDelivery` resolves to
 * `pending` synchronously, docs/18 §11).
 */

const CUSTOMER_PHONE = '+23566000001';
const COURIER_PHONE = '+23566000002';
const RESTAURANT_STAFF_PHONE = '+23566000004';

let app: NestFastifyApplication;
let prisma: PrismaService;
let redis: RedisService;
let server: Server;

async function loginViaOtp(phone: string): Promise<{ access: string }> {
  await request(server).post('/v1/auth/otp/request').send({ phone, purpose: 'login' }).expect(202);
  const code = await redis.client.get(mockOtpKey(phone));
  if (!code) throw new Error(`No mock OTP code for ${phone}`);
  const res = await request(server)
    .post('/v1/auth/otp/verify')
    .send({ phone, code, purpose: 'login' })
    .expect(200);
  return { access: (res.body as { access: string }).access };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  configureApp(app);
  server = await listenOnLoopback(app);
  prisma = app.get(PrismaService);
  redis = app.get(RedisService);
}, 30_000);

afterAll(async () => {
  await app?.close();
});

const ADMIN_PHONE = '+23566000007'; // seeded (apps/api/prisma/seed.ts)

/**
 * This seeded courier (`+23566000002`) is shared with other integration
 * files (`walking-skeleton`, `admin-rbac`), each expected to leave it free
 * for the next one. A test that fails mid-flight before reaching its own
 * cleanup can leave a dangling active delivery behind. `GET :id/code` is
 * `@RequireRole('customer')`-only (ownership-checked), so a courier cannot
 * read it to self-complete a stray delivery of an unknown customer's order —
 * self-heal instead as an admin would, via the real `admin_force_cancel`
 * transition (`picked_up`/`on_the_way` included), rather than assuming
 * whatever ran earlier left things clean.
 */
async function freeCourierOfAnyDanglingDelivery(courierAccess: string): Promise<void> {
  const listing = await request(server)
    .get('/v1/couriers/me/deliveries')
    .set('Authorization', `Bearer ${courierAccess}`)
    .expect(200);
  const dangling = listing.body as Array<{ id: string }>;
  if (dangling.length === 0) return;
  const { access: adminAccess } = await loginViaOtp(ADMIN_PHONE);
  for (const d of dangling) {
    await request(server)
      .post(`/v1/deliveries/${d.id}/cancel`)
      .set('Authorization', `Bearer ${adminAccess}`)
      .set('idempotency-key', `int-b10-cleanup-cancel-${randomUUID()}`)
      .send({ reason: 'B-10 test cleanup: dangling delivery from an earlier run' })
      .expect((r) => expect([200, 409]).toContain(r.status));
  }
}

describe('B-10 — amountToCollect over a real cash-on-delivery order', () => {
  it('SC01 — a courier handling an active cash order sees the exact amount to collect', async () => {
    const { access: customerAccess } = await loginViaOtp(CUSTOMER_PHONE);
    const { access: courierAccess } = await loginViaOtp(COURIER_PHONE);
    const { access: restaurantStaffAccess } = await loginViaOtp(RESTAURANT_STAFF_PHONE);
    const courierId = (
      await prisma.user.findFirstOrThrow({ where: { phone: COURIER_PHONE }, select: { id: true } })
    ).id;
    await freeCourierOfAnyDanglingDelivery(courierAccess);

    const restaurant = await prisma.restaurant.findFirstOrThrow({ where: { slug: 'chez-fatime' } });
    const poulet = await prisma.product.findFirstOrThrow({
      where: { restaurantId: restaurant.id, name: 'Poulet braisé' },
    });
    const portionGroup = await prisma.productOptionGroup.findFirstOrThrow({
      where: { productId: poulet.id, name: 'Portion' },
    });
    const entier = await prisma.productOption.findFirstOrThrow({
      where: { optionGroupId: portionGroup.id, name: 'Entier' },
    });

    await request(server)
      .post('/v1/users/me/addresses')
      .set('Authorization', `Bearer ${customerAccess}`)
      .send({ label: 'Domicile', quartier: 'Klemat', coordinates: { lat: 12.11, lng: 15.05 } })
      .expect(201);
    await request(server)
      .post('/v1/carts/items')
      .set('Authorization', `Bearer ${customerAccess}`)
      .send({ productId: poulet.id, quantity: 1, selectedOptionIds: [entier.id] })
      .expect(201);
    const order = await request(server)
      .post('/v1/orders')
      .set('Authorization', `Bearer ${customerAccess}`)
      .set('idempotency-key', `int-b10-order-${randomUUID()}`)
      .send({})
      .expect(201);
    const orderId: string = order.body.order.id;
    const totalMinor: string = order.body.order.total.minor;
    const currency: string = order.body.order.total.currency;

    // Real cash payment: `collectedOnDelivery` resolves `pending` synchronously
    // (no webhook) and emits `payment.on_delivery`, placing the order.
    await request(server)
      .post('/v1/payments')
      .set('Authorization', `Bearer ${customerAccess}`)
      .set('idempotency-key', `int-b10-payment-${randomUUID()}`)
      .send({ orderId, providerCode: 'cash', methodCode: 'cash' })
      .expect(201);

    async function orderStatus(expected: string): Promise<void> {
      for (let i = 0; i < 50; i++) {
        const res = await request(server)
          .get(`/v1/orders/${orderId}`)
          .set('Authorization', `Bearer ${customerAccess}`)
          .expect(200);
        if (res.body.status === expected) return;
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error(`order ${orderId} never reached ${expected}`);
    }
    await orderStatus('placed');

    await request(server)
      .post(`/v1/orders/${orderId}/confirm`)
      .set('Authorization', `Bearer ${restaurantStaffAccess}`)
      .expect(200);

    const pickup = (
      await prisma.$queryRaw<Array<{ lat: number; lng: number }>>`
          SELECT ST_Y(geom::geometry) AS lat, ST_X(geom::geometry) AS lng
          FROM restaurants WHERE id = ${restaurant.id}::uuid
        `
    )[0]!;
    await request(server)
      .post('/v1/couriers/me/status')
      .set('Authorization', `Bearer ${courierAccess}`)
      .send({ status: 'online' })
      .expect((r) => expect([200, 201]).toContain(r.status));
    await request(server)
      .post('/v1/couriers/me/location')
      .set('Authorization', `Bearer ${courierAccess}`)
      .send({ lat: pickup.lat + 0.001, lng: pickup.lng, accuracyM: 10 })
      .expect((r) => expect([200, 201, 204]).toContain(r.status));

    await request(server)
      .post(`/v1/orders/${orderId}/ready`)
      .set('Authorization', `Bearer ${restaurantStaffAccess}`)
      .expect(200);

    let deliveryId: string | null = null;
    for (let i = 0; i < 50 && !deliveryId; i++) {
      const delivery = await prisma.delivery.findUnique({
        where: { orderId },
        select: { id: true },
      });
      const offer = delivery
        ? await prisma.deliveryOffer.findFirst({
            where: { courierId, status: 'offered', deliveryId: delivery.id },
            select: { deliveryId: true },
          })
        : null;
      if (offer) deliveryId = offer.deliveryId;
      else await new Promise((r) => setTimeout(r, 100));
    }
    expect(deliveryId).not.toBeNull();

    await request(server)
      .post(`/v1/deliveries/${deliveryId}/accept`)
      .set('Authorization', `Bearer ${courierAccess}`)
      .set('idempotency-key', `int-b10-accept-${randomUUID()}`)
      .expect((r) => expect([200, 201]).toContain(r.status));

    // Order.status stays 'courier_assigned' through accept (Delivery-level
    // sub-states have no Order.status equivalent) — the window B-10 targets.
    const afterAccept = await request(server)
      .get(`/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${customerAccess}`)
      .expect(200);
    expect((afterAccept.body as { status: string }).status).toBe('courier_assigned');

    const listing = await request(server)
      .get('/v1/couriers/me/deliveries')
      .set('Authorization', `Bearer ${courierAccess}`)
      .expect(200);
    const mine = (
      listing.body as Array<{
        id: string;
        context: { amountToCollect: unknown; doorTransferDeclared: boolean };
      }>
    ).find((d) => d.id === deliveryId);
    expect(mine).toBeDefined();
    expect(mine!.context.amountToCollect).toEqual({ minor: totalMinor, currency });
    // CTO review of payment.door_claimed: a plain cash order with no door
    // claim must read as "to collect", never ambiguous with "declared paid".
    expect(mine!.context.doorTransferDeclared).toBe(false);

    // Complete the delivery: (a) frees the courier for other tests sharing
    // this seeded fixture, (b) real proof that collection, once it happens
    // automatically at `delivered`, makes the amount disappear — not just
    // asserted from a unit fake.
    await request(server)
      .post(`/v1/deliveries/${deliveryId}/pickup`)
      .set('Authorization', `Bearer ${courierAccess}`)
      .set('idempotency-key', `int-b10-pickup-${randomUUID()}`)
      .expect(200);
    const proofCode = (
      await request(server)
        .get(`/v1/deliveries/${deliveryId}/code`)
        .set('Authorization', `Bearer ${customerAccess}`)
        .expect(200)
    ).body.code as string;
    await request(server)
      .post(`/v1/deliveries/${deliveryId}/deliver`)
      .set('Authorization', `Bearer ${courierAccess}`)
      .set('idempotency-key', `int-b10-deliver-${randomUUID()}`)
      .send({ proofCode })
      .expect(200);

    const afterDelivery = await request(server)
      .get('/v1/couriers/me/deliveries')
      .set('Authorization', `Bearer ${courierAccess}`)
      .expect(200);
    const mineAfter = (afterDelivery.body as Array<{ id: string }>).find(
      (d) => d.id === deliveryId,
    );
    // `listActiveForCourier` only returns active statuses — delivered drops off the list,
    // which is itself proof the amount is no longer surfaced once collected.
    expect(mineAfter).toBeUndefined();
  }, 30_000);
});
