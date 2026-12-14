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

// PAY-04 (`automaticRefundReason`, `order-reversal-entries.ts`) reads
// `endedByRole`/`endReason` off `getCancellationFacts` to word the refund
// reason shown to operations. B-10's `payment.door_claimed` marker
// (fromStatus === toStatus, no real transition) must never be picked up as
// "the row that ended the order" just because it happens to be the latest
// one at query time.

function build(
  history: Array<{
    fromStatus: string | null;
    toStatus: string;
    actorRole: string | null;
    reason: string | null;
  }>,
) {
  const findUnique = vi.fn().mockResolvedValue({ code: 'ORD-1', status: 'cancelled' });
  const findMany = vi.fn().mockResolvedValue(history);
  const prisma = {
    order: { findUnique },
    orderStatusHistory: { findMany },
  } as unknown as PrismaService;

  return new OrdersService(
    prisma,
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

describe('OrdersService.getCancellationFacts — real transitions only (PAY-04, B-10 CTO review)', () => {
  it('a payment.door_claimed marker after the real cancellation is ignored: endedByRole/endReason come from the real transition', async () => {
    const orders = build([
      {
        fromStatus: 'awaiting_payment',
        toStatus: 'placed',
        actorRole: null,
        reason: 'payment.on_delivery:p-1',
      },
      {
        fromStatus: 'placed',
        toStatus: 'courier_assigned',
        actorRole: 'system',
        reason: 'dispatch',
      },
      // B-10 marker: same status in and out — never a real transition.
      {
        fromStatus: 'courier_assigned',
        toStatus: 'courier_assigned',
        actorRole: null,
        reason: 'payment.door_claimed:p-1',
      },
      {
        fromStatus: 'courier_assigned',
        toStatus: 'cancelled',
        actorRole: 'customer',
        reason: 'changed my mind',
      },
    ]);

    const facts = await orders.getCancellationFacts('order-1');

    expect(facts.endedByRole).toBe('customer');
    expect(facts.endReason).toBe('changed my mind');
  });

  it('a marker with nothing real after it does not surface as the ending cause', async () => {
    const orders = build([
      {
        fromStatus: 'placed',
        toStatus: 'courier_assigned',
        actorRole: 'system',
        reason: 'dispatch',
      },
      {
        fromStatus: 'courier_assigned',
        toStatus: 'courier_assigned',
        actorRole: null,
        reason: 'payment.door_claimed:p-1',
      },
    ]);

    const facts = await orders.getCancellationFacts('order-1');

    expect(facts.endedByRole).toBe('system');
    expect(facts.endReason).toBe('dispatch');
  });
});
