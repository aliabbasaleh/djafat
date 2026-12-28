import { describe, expect, it, vi } from 'vitest';
import type { ModuleRef } from '@nestjs/core';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { OrdersService } from './orders.service';
import type { PrismaService } from '../../infra/prisma/prisma.service';
import type { OutboxService } from '../../infra/outbox/outbox.service';
import type { IdempotencyService } from '../../common/idempotency/idempotency.service';
import type { CatalogService } from '../catalog/catalog.service';
import type { PricingService } from '../pricing/pricing.service';
import type { PlatformService } from '../platform/platform.service';
import type { CartsService } from '../carts/carts.service';
import type { AddressesService } from '../addresses/addresses.service';
import type { UsersService } from '../users/users.service';
import type { OutboxEnvelope } from '@djafat/types';

// B-10 (docs/08 §8.14) — the customer claims, at the door, to have paid by
// transfer instead of cash. `orders` must know this without reading `payments`.

function build(prisma: Record<string, unknown>) {
  return new OrdersService(
    prisma as unknown as PrismaService,
    {} as unknown as CatalogService,
    {} as unknown as PricingService,
    {} as unknown as PlatformService,
    {} as unknown as CartsService,
    {} as unknown as AddressesService,
    {} as unknown as UsersService,
    { enqueue: vi.fn() } as unknown as OutboxService,
    {} as unknown as IdempotencyService,
    { emit: vi.fn() } as unknown as EventEmitter2,
    {} as unknown as ModuleRef,
  );
}

/**
 * A fake database with what `markDoorClaimed` uses: one transaction that
 * locks the order row (`$queryRaw … FOR UPDATE`) and the history table. The
 * lock is real enough to matter: transactions run one after another, like two
 * PostgreSQL sessions waiting on the same row.
 */
function fakeDb(orderStatus: string | null, existingMarker: boolean) {
  const history: Array<Record<string, unknown>> = existingMarker
    ? [{ id: 'hist-already', orderId: 'o-1', reason: 'payment.door_claimed:p-1' }]
    : [];
  const queryRaw = vi.fn().mockResolvedValue(orderStatus ? [{ status: orderStatus }] : []);
  const findFirst = vi.fn(async ({ where }: { where: { orderId: string; reason: string } }) =>
    history.find((h) => h['orderId'] === where.orderId && h['reason'] === where.reason)
      ? { id: 'hist' }
      : null,
  );
  const create = vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
    history.push(data);
    return {};
  });
  const tx = { $queryRaw: queryRaw, orderStatusHistory: { findFirst, create } };
  let chain: Promise<unknown> = Promise.resolve();
  const $transaction = vi.fn((fn: (t: typeof tx) => Promise<unknown>) => {
    const run = chain.then(() => fn(tx));
    chain = run.catch(() => undefined);
    return run;
  });
  return { prisma: { $transaction }, history, queryRaw, findFirst, create };
}

const ORDER = '11111111-1111-4111-8111-111111111111';
const PAYMENT = '22222222-2222-4222-8222-222222222222';

describe('OrdersService.markDoorClaimed — payment.door_claimed (B-10)', () => {
  it('writes a same-status marker row on the first claim', async () => {
    const db = fakeDb('on_the_way', false);
    const orders = build(db.prisma);

    await orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' });

    expect(db.findFirst).toHaveBeenCalledWith({
      where: { orderId: 'o-1', reason: 'payment.door_claimed:p-1' },
      select: { id: true },
    });
    expect(db.create).toHaveBeenCalledWith({
      data: {
        orderId: 'o-1',
        fromStatus: 'on_the_way',
        toStatus: 'on_the_way',
        reason: 'payment.door_claimed:p-1',
      },
    });
  });

  it('is idempotent on replay: a second claim for the same payment writes nothing', async () => {
    const db = fakeDb('on_the_way', true);
    const orders = build(db.prisma);

    await orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' });

    // The order row is locked first on purpose (see the next test); what
    // matters is that nothing is written a second time.
    expect(db.create).not.toHaveBeenCalled();
  });

  it('two deliveries at the same moment (fast emit + relayed outbox row) write ONE marker', async () => {
    const db = fakeDb('on_the_way', false);
    const orders = build(db.prisma);

    await Promise.all([
      orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' }),
      orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' }),
    ]);

    expect(db.create).toHaveBeenCalledTimes(1);
    expect(db.history).toHaveLength(1);
    // Each delivery locks the order row before it looks for a marker.
    expect(String(db.queryRaw.mock.calls[0]?.[0])).toContain('FOR UPDATE');
  });

  it('a now-missing order (should not happen) is a no-op, never a crash', async () => {
    const db = fakeDb(null, false);
    const orders = build(db.prisma);

    await orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' });

    expect(db.create).not.toHaveBeenCalled();
  });

  it('a database error is thrown, never swallowed (the relayed event then stays pending and is retried)', async () => {
    const db = fakeDb('on_the_way', false);
    db.create.mockRejectedValueOnce(new Error('connection lost'));
    const orders = build(db.prisma);

    await expect(orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' })).rejects.toThrow(
      'connection lost',
    );
  });
});

describe('OrdersService.onRelayedDomainEvent — the durable half of payment.door_claimed (B-10)', () => {
  const envelope = (eventType: string, payload: unknown) =>
    ({
      id: 'outbox-1',
      eventType,
      aggregate: 'payment',
      aggregateId: PAYMENT,
      payload,
      createdAt: '2026-12-27T12:00:00.000Z',
    }) as unknown as OutboxEnvelope;

  it('writes the marker from the relayed outbox row, as the fast emit would', async () => {
    const db = fakeDb('on_the_way', false);
    const orders = build(db.prisma);

    await orders.onRelayedDomainEvent(
      envelope('payment.door_claimed', { orderId: ORDER, paymentId: PAYMENT }),
    );

    expect(db.create).toHaveBeenCalledWith({
      data: {
        orderId: ORDER,
        fromStatus: 'on_the_way',
        toStatus: 'on_the_way',
        reason: `payment.door_claimed:${PAYMENT}`,
      },
    });
  });

  it('delivered twice (at least once), still one marker', async () => {
    const db = fakeDb('on_the_way', false);
    const orders = build(db.prisma);
    const e = envelope('payment.door_claimed', { orderId: ORDER, paymentId: PAYMENT });

    await orders.onRelayedDomainEvent(e);
    await orders.onRelayedDomainEvent(e);

    expect(db.create).toHaveBeenCalledTimes(1);
  });

  it('ignores every other event type', async () => {
    const db = fakeDb('on_the_way', false);
    const orders = build(db.prisma);

    await orders.onRelayedDomainEvent(
      envelope('payment.succeeded', { orderId: ORDER, paymentId: PAYMENT }),
    );

    expect(db.prisma.$transaction).not.toHaveBeenCalled();
  });

  it.each([
    ['no payload', null],
    ['orderId missing', { paymentId: PAYMENT }],
    ['orderId not a UUID', { orderId: "x'; drop table orders; --", paymentId: PAYMENT }],
    ['paymentId not a string', { orderId: ORDER, paymentId: 42 }],
  ])(
    'a malformed payload (%s) is dropped without touching the database or throwing',
    async (_c, payload) => {
      const db = fakeDb('on_the_way', false);
      const orders = build(db.prisma);

      await expect(
        orders.onRelayedDomainEvent(envelope('payment.door_claimed', payload)),
      ).resolves.toBeUndefined();
      expect(db.prisma.$transaction).not.toHaveBeenCalled();
    },
  );

  it('a database error propagates, so the consumer leaves the event pending', async () => {
    const db = fakeDb('on_the_way', false);
    db.create.mockRejectedValueOnce(new Error('deadlock detected'));
    const orders = build(db.prisma);

    await expect(
      orders.onRelayedDomainEvent(
        envelope('payment.door_claimed', { orderId: ORDER, paymentId: PAYMENT }),
      ),
    ).rejects.toThrow('deadlock detected');
  });
});
