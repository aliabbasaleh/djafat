import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/infra/prisma/prisma.service';
import { DeliveriesService } from '../src/modules/deliveries/deliveries.service';

/**
 * B-60 (DLV-03) — the pickup's atomicity against a REAL PostgreSQL.
 *
 * The unit suite (`src/modules/deliveries/pickup-atomicity.spec.ts`) proves the
 * structure and the recovery logic, but it cannot prove the rollback: its fake
 * DB runs `$transaction`'s callback and never undoes the in-memory rows. Only a
 * real transaction can show that a pickup which fails half-way leaves NOTHING
 * behind — which is the whole point of the fix, because the old code's four
 * separate writes left a delivery stuck at `picked_up`, or `on_the_way` with no
 * delivery code, and nobody could finish either.
 *
 * The failure is injected through real DATA, not a mock: a
 * `delivery_code_presets` row whose `reference` is not valid ciphertext, so
 * `decryptAtRest` throws inside the transaction, exactly in the window between
 * the status write and the code write. That is a production-plausible failure
 * (a rotated key, a corrupted row), and it needs no test double at all.
 *
 * No HTTP and no dispatch here on purpose: the rows are built directly so the
 * test is deterministic, and the `courier_id` used is a seeded NON-courier
 * user, so `deliveries_one_active_per_courier_idx` can never collide with the
 * shared seeded courier that the other integration files hold in flight.
 */

let app: NestFastifyApplication;
let prisma: PrismaService;
let service: DeliveriesService;

/** Seeded fixtures (apps/api/prisma/seed.ts), resolved once. */
let restaurantId: string;
let countryId: string;
let cityId: string;
let customerId: string;
let actorId: string;

const createdOrderIds: string[] = [];

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  prisma = app.get(PrismaService);
  service = app.get(DeliveriesService);

  const restaurant = await prisma.restaurant.findFirstOrThrow({
    where: { slug: 'chez-fatime' },
    select: { id: true, countryId: true, cityId: true },
  });
  restaurantId = restaurant.id;
  countryId = restaurant.countryId;
  cityId = restaurant.cityId;
  customerId = (
    await prisma.user.findFirstOrThrow({
      where: { phone: '+23566000001' },
      select: { id: true },
    })
  ).id;
  // Restaurant staff: a real `users` row (both `courier_id` and
  // `delivery_proofs.created_by` are FKs to it) that NO other integration file
  // ever uses as a courier.
  actorId = (
    await prisma.user.findFirstOrThrow({
      where: { phone: '+23566000004' },
      select: { id: true },
    })
  ).id;
}, 30_000);

afterEach(async () => {
  // Leave nothing behind: a dangling active delivery is exactly what forces the
  // other integration files to self-heal before they can start.
  for (const orderId of createdOrderIds.splice(0)) {
    const delivery = await prisma.delivery.findUnique({
      where: { orderId },
      select: { id: true },
    });
    if (delivery) {
      await prisma.deliveryProof.deleteMany({ where: { deliveryId: delivery.id } });
      await prisma.outbox.deleteMany({ where: { aggregateId: delivery.id } });
      await prisma.delivery.delete({ where: { id: delivery.id } });
    }
    await prisma.deliveryCodePreset.deleteMany({ where: { orderId } });
    // A nominal pickup really moves the ORDER too (`onDeliveryPickedUp`), which
    // writes history rows; `orders.id` is their FK, so they go first.
    await prisma.orderStatusHistory.deleteMany({ where: { orderId } });
    await prisma.outbox.deleteMany({ where: { aggregateId: orderId } });
    await prisma.order.delete({ where: { id: orderId } });
  }
});

afterAll(async () => {
  await app?.close();
});

/** A minimal real order + delivery, at the status the caller asks for. */
async function seedDelivery(
  status: string,
  deliveryData: { pickedUpAt?: Date; onTheWayAt?: Date } = {},
): Promise<{ orderId: string; deliveryId: string }> {
  const order = await prisma.order.create({
    data: {
      code: `ATOM-${randomUUID().slice(0, 8)}`,
      idempotencyKey: randomUUID(),
      countryId,
      cityId,
      customerId,
      restaurantId,
      // `courier_assigned`, not `ready`: the whole application is booted here,
      // so `OrdersService.onDeliveryPickedUp` really listens to the
      // `delivery.picked_up` this pickup emits, and `courier_assigned ->
      // picked_up -> on_the_way` is the hop pair the order machine defines.
      // Seeding `ready` would make that listener throw inside the event bus —
      // a failure belonging to the fixture, not to the behaviour under test.
      status: 'courier_assigned',
      currency: 'XAF',
      totalMinor: 5_000n,
      courierFeeMinor: 1_200n,
    },
    select: { id: true },
  });
  createdOrderIds.push(order.id);
  const delivery = await prisma.delivery.create({
    data: {
      orderId: order.id,
      courierId: actorId,
      status,
      currency: 'XAF',
      courierFeeMinor: 1_200n,
      assignedAt: new Date(),
      acceptedAt: new Date(),
      ...deliveryData,
    },
    select: { id: true },
  });
  return { orderId: order.id, deliveryId: delivery.id };
}

describe('pickup atomicity against a real PostgreSQL (B-60 DLV-03)', () => {
  it('rolls the status back when the delivery code cannot be written — nothing half-done survives', async () => {
    const { orderId, deliveryId } = await seedDelivery('courier_accepted');
    // Real data-level failure inside the transaction: `decryptAtRest` rejects
    // this reference, between the status write and the code write.
    await prisma.deliveryCodePreset.create({
      data: {
        orderId,
        valueHash: 'not-a-real-hash',
        reference: 'corrupted-not-valid-ciphertext',
        createdBy: actorId,
      },
    });

    await expect(service.markPickedUp(deliveryId, actorId, randomUUID())).rejects.toThrow();

    const after = await prisma.delivery.findUniqueOrThrow({ where: { id: deliveryId } });
    // Before this fix the status write had already committed on its own, and
    // the delivery was stranded — `picked_up`, or `on_the_way` with no code.
    expect(after.status).toBe('courier_accepted');
    expect(after.pickedUpAt).toBeNull();
    expect(after.onTheWayAt).toBeNull();
    expect(await prisma.deliveryProof.count({ where: { deliveryId } })).toBe(0);
    // The outbox event must not survive a pickup that never happened either:
    // the relay would otherwise tell the rest of the system it did.
    expect(await prisma.outbox.count({ where: { aggregateId: deliveryId } })).toBe(0);
  });

  it('finishes a pickup interrupted at picked_up, keeping the real pickup time (real SQL coalesce)', async () => {
    const interruptedAt = new Date(Date.now() - 9 * 60_000);
    const { deliveryId } = await seedDelivery('picked_up', { pickedUpAt: interruptedAt });

    await service.markPickedUp(deliveryId, actorId, randomUUID());

    const after = await prisma.delivery.findUniqueOrThrow({ where: { id: deliveryId } });
    expect(after.status).toBe('on_the_way');
    // `coalesce(picked_up_at, now())` as PostgreSQL really evaluates it — the
    // fake DB can only emulate this.
    expect(after.pickedUpAt?.getTime()).toBe(interruptedAt.getTime());
    expect(after.onTheWayAt).not.toBeNull();
    // And the code the interrupted attempt never wrote now exists, so the
    // delivery can actually be completed.
    expect(await prisma.deliveryProof.count({ where: { deliveryId, type: 'delivery_code' } })).toBe(
      1,
    );
  });

  it('commits the status, the code and the outbox event together on a nominal pickup', async () => {
    const { deliveryId } = await seedDelivery('courier_accepted');

    const result = await service.markPickedUp(deliveryId, actorId, randomUUID());

    expect(result.status).toBe('created');
    const after = await prisma.delivery.findUniqueOrThrow({ where: { id: deliveryId } });
    expect(after.status).toBe('on_the_way');
    expect(after.pickedUpAt).not.toBeNull();
    expect(after.onTheWayAt).not.toBeNull();
    expect(await prisma.deliveryProof.count({ where: { deliveryId, type: 'delivery_code' } })).toBe(
      1,
    );
    expect(
      await prisma.outbox.count({
        where: { aggregateId: deliveryId, eventType: 'delivery.picked_up' },
      }),
    ).toBe(1);
  });
});
