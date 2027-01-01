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

/**
 * B-60 — an order that LOSES its delivery and cannot follow it to `cancelled`
 * used to be reported as a "no-op" at `debug`, a level production drops. Two
 * very different situations were hidden behind that one line, and only one of
 * them is harmless.
 *
 * The refusal here is the REAL one: `assertOrderTransition` from `@djafat/core`
 * is not stubbed, so the error comes from the actual state machine refusing
 * `on_the_way -> cancelled` — a hop it genuinely does not define (documented
 * debt, docs/25 §23). Nothing about the money rule is asserted, because this
 * change deliberately reports the gap instead of deciding it.
 */

interface CapturedLogs {
  readonly error: ReturnType<typeof vi.fn>;
  readonly debug: ReturnType<typeof vi.fn>;
}

function build(statusInTransaction: string, statusWhenDiagnosed = statusInTransaction) {
  const prisma = {
    // `transitionOrder` reads the status under `FOR UPDATE` inside its own
    // transaction; the diagnosis that follows a refusal re-reads it outside.
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        $queryRaw: vi
          .fn()
          .mockResolvedValue([{ status: statusInTransaction, restaurant_id: 'restaurant-1' }]),
        $executeRaw: vi.fn(),
        orderStatusHistory: { create: vi.fn() },
      }),
    ),
    order: { findUnique: vi.fn().mockResolvedValue({ status: statusWhenDiagnosed }) },
  } as unknown as PrismaService;

  const orders = new OrdersService(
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
  const logs: CapturedLogs = { error: vi.fn(), debug: vi.fn() };
  Object.assign(orders as unknown as { logger: unknown }, { logger: logs });
  return { orders, logs, prisma };
}

describe('an order that loses its delivery is reported, not swallowed (B-60)', () => {
  it('a delivery that fails AFTER pickup leaves the order live — logged as an error naming the order and its status', async () => {
    const { orders, logs } = build('on_the_way');

    await orders.onDeliveryFailed({ orderId: 'order-42' });

    expect(logs.error).toHaveBeenCalledTimes(1);
    const message = String(logs.error.mock.calls[0]?.[0]);
    // The three things whoever reads the log needs: which order, where it is
    // stuck, and that a human has to decide.
    expect(message).toContain('order-42');
    expect(message).toContain('on_the_way');
    expect(message).toContain('manual decision');
    expect(logs.debug).not.toHaveBeenCalled();
  });

  it('the same after pickup_in_progress has been passed — picked_up is just as stuck', async () => {
    const { orders, logs } = build('picked_up');

    await orders.onDeliveryCancelled({ orderId: 'order-43' });

    expect(logs.error).toHaveBeenCalledTimes(1);
    expect(String(logs.error.mock.calls[0]?.[0])).toContain('picked_up');
  });

  it('an order already terminal stays a silent no-op — that one really is idempotent', async () => {
    // A customer cancel that raced the delivery cancellation: the order ended
    // by another path, and there is nothing to report.
    const { orders, logs } = build('cancelled');

    await orders.onDeliveryCancelled({ orderId: 'order-44' });

    expect(logs.error).not.toHaveBeenCalled();
    expect(logs.debug).toHaveBeenCalledTimes(1);
    expect(String(logs.debug.mock.calls[0]?.[0])).toContain('no-op');
  });

  it('a delivered order is terminal too, and is not reported either', async () => {
    const { orders, logs } = build('delivered');

    await orders.onDeliveryFailed({ orderId: 'order-45' });

    expect(logs.error).not.toHaveBeenCalled();
    expect(logs.debug).toHaveBeenCalledTimes(1);
  });

  it('a cancellation the machine DOES allow still goes through untouched', async () => {
    // `courier_assigned -> cancelled` on the `delivery_cancelled_or_failed`
    // trigger is a defined system hop, so nothing is caught and nothing is
    // logged: this change must not turn a working path noisy.
    const { orders, logs } = build('courier_assigned');

    await orders.onDeliveryCancelled({ orderId: 'order-46' });

    expect(logs.error).not.toHaveBeenCalled();
    expect(logs.debug).not.toHaveBeenCalled();
  });

  it('BEFORE pickup is exactly where the machine stops: ready cancels, picked_up cannot', async () => {
    // The boundary in one test, so the debt this change reports is pinned to a
    // status rather than described in a comment. `ready` and `courier_assigned`
    // are the ONLY statuses from which a lost delivery cancels its order today.
    const { orders: stillPossible, logs: quiet } = build('ready');
    await stillPossible.onDeliveryFailed({ orderId: 'order-47' });
    expect(quiet.error).not.toHaveBeenCalled();

    const { orders: tooLate, logs: loud } = build('picked_up');
    await tooLate.onDeliveryFailed({ orderId: 'order-48' });
    expect(loud.error).toHaveBeenCalledTimes(1);
  });
});
