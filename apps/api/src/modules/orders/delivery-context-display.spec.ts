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
 * Bloc 11 — `getDeliveryContext`'s human-readable fields (docs/34
 * §offer-context): the courier app needs more than coordinates to show
 * "where to go" — restaurant name/address/phone, and the dropoff's
 * label/composed address/recipient phone. Added to the SAME port method
 * `deliveries` already consumed for dispatch (`OrderAmountPort`), not a new
 * one — see the port's own doc comment for why this must never become a
 * `deliveries`→`orders`/`catalog` table join.
 */

function build(
  row: Record<string, unknown> | null,
  hasPrepaidHistory: boolean,
  hasDoorClaimedHistory = false,
) {
  const queryRaw = vi.fn().mockResolvedValue(row ? [row] : []);
  const findFirst = vi.fn().mockImplementation((args: { where: { reason?: unknown } }) => {
    const reason = args.where.reason as { startsWith?: string } | undefined;
    if (reason?.startsWith === 'payment.door_claimed:') {
      return Promise.resolve(hasDoorClaimedHistory ? { id: 'hist-door-1' } : null);
    }
    return Promise.resolve(hasPrepaidHistory ? { id: 'hist-1' } : null);
  });
  const prisma = {
    $queryRaw: queryRaw,
    orderStatusHistory: { findFirst },
    order: { count: vi.fn().mockResolvedValue(0) }, // FEAT-015: prior delivered orders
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
  return orders;
}

function baseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-1',
    code: 'ORD-1',
    restaurant_id: 'r1',
    customer_id: 'c1',
    currency: 'XAF',
    status: 'courier_assigned',
    total_minor: 5000n,
    courier_fee_minor: 1000n,
    pickup_lat: 12.1,
    pickup_lng: 15.0,
    dropoff_lat: 12.2,
    dropoff_lng: 15.1,
    restaurant_name: 'Chez Fatimé',
    restaurant_address: 'Avenue Charles de Gaulle',
    restaurant_phone: '+23566000001',
    dropoff_label: 'Maison',
    dropoff_quartier: 'Klemat',
    dropoff_street: 'Rue 123',
    dropoff_landmark: 'Près de la pharmacie',
    dropoff_recipient_phone: '+23566000002',
    ...overrides,
  };
}

describe('OrdersService.getDeliveryContext — human-readable fields (Bloc 11)', () => {
  it('surfaces restaurant name/address/phone and composes the dropoff address', async () => {
    const orders = build(baseRow(), false);
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.restaurantName).toBe('Chez Fatimé');
    expect(ctx.restaurantAddress).toBe('Avenue Charles de Gaulle');
    expect(ctx.restaurantPhone).toBe('+23566000001');
    expect(ctx.dropoffLabel).toBe('Maison');
    expect(ctx.dropoffAddress).toBe('Klemat, Rue 123, Près de la pharmacie');
    expect(ctx.dropoffPhone).toBe('+23566000002');
  });

  it('composes a partial address from whichever parts are present', async () => {
    const orders = build(
      baseRow({ dropoff_quartier: null, dropoff_street: 'Rue 123', dropoff_landmark: null }),
      false,
    );
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.dropoffAddress).toBe('Rue 123');
  });

  it('returns null, never an empty string, when every address part is absent', async () => {
    const orders = build(
      baseRow({ dropoff_quartier: null, dropoff_street: null, dropoff_landmark: null }),
      false,
    );
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.dropoffAddress).toBeNull();
  });

  it('a restaurant with no address_text/phone on file surfaces null, not a crash', async () => {
    const orders = build(baseRow({ restaurant_address: null, restaurant_phone: null }), false);
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.restaurantAddress).toBeNull();
    expect(ctx.restaurantPhone).toBeNull();
    expect(ctx.restaurantName).toBe('Chez Fatimé'); // name is NOT nullable — every restaurant has one
  });
});

/**
 * B-10 (FEAT-033-Q15): the cash the courier must collect, server-computed —
 * never estimated on the client. Gate: NOT prepaid (`courierFeeInPool` false)
 * AND the order is in a status where a courier is actively handling it
 * (`courier_assigned`/`picked_up`/`on_the_way`). `delivered` is excluded
 * because `payments`' own `delivery.delivered` reaction already marks the
 * cash payment collected at that exact instant; `cancelled`/`rejected`/
 * `expired` because there is nothing left to collect. No partial-payment
 * concept exists in this codebase (one `Payment` row per order): the amount
 * is always the whole order total, never a remainder.
 */
describe('OrdersService.getDeliveryContext — amountToCollect (B-10)', () => {
  it.each(['courier_assigned', 'picked_up', 'on_the_way'])(
    'SC01 — cash order, courier actively handling (%s): shows the full order total',
    async (status) => {
      const orders = build(baseRow({ status, total_minor: 7500n }), false);
      const ctx = await orders.getDeliveryContext('order-1');
      expect(ctx.amountToCollect).toEqual({ minor: 7500n, currency: 'XAF' });
      expect(ctx.doorTransferDeclared).toBe(false);
    },
  );

  it('SC02 — prepaid order (mobile money): never shows an amount, whatever the status', async () => {
    const orders = build(baseRow({ status: 'courier_assigned' }), true);
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.amountToCollect).toBeNull();
    expect(ctx.doorTransferDeclared).toBe(false);
  });

  it('SC03 — delivered: the cash was already collected automatically, no longer shown', async () => {
    const orders = build(baseRow({ status: 'delivered' }), false);
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.amountToCollect).toBeNull();
  });

  it.each(['cancelled', 'rejected', 'expired'])(
    'SC04 — %s: nothing left to collect',
    async (status) => {
      const orders = build(baseRow({ status }), false);
      const ctx = await orders.getDeliveryContext('order-1');
      expect(ctx.amountToCollect).toBeNull();
    },
  );

  it.each(['placed', 'confirmed', 'preparing', 'ready'])(
    'SC05 — %s: no courier handling it yet, nothing shown even though it is cash',
    async (status) => {
      const orders = build(baseRow({ status }), false);
      const ctx = await orders.getDeliveryContext('order-1');
      expect(ctx.amountToCollect).toBeNull();
    },
  );

  it('SC06 — amount matches the order total exactly, not an approximation', async () => {
    const orders = build(baseRow({ status: 'on_the_way', total_minor: 12345n }), false);
    const ctx = await orders.getDeliveryContext('order-1');
    expect(ctx.amountToCollect?.minor).toBe(12345n);
    expect(ctx.amountToCollect?.currency).toBe('XAF');
  });

  it.each(['courier_assigned', 'picked_up', 'on_the_way'])(
    'SC07 — claimed paid at the door by transfer (%s): never shows cash to collect (docs/08 §8.14)',
    async (status) => {
      const orders = build(baseRow({ status, total_minor: 7500n }), false, true);
      const ctx = await orders.getDeliveryContext('order-1');
      expect(ctx.amountToCollect).toBeNull();
      // CTO review of payment.door_claimed: `null` here must never be read as
      // "verified paid" — this flag is what lets a courier/screen tell a mere
      // declaration apart from genuinely confirmed collection (SC02, SC03).
      expect(ctx.doorTransferDeclared).toBe(true);
    },
  );

  it('SC08 — "nothing to collect" is not one fact: prepaid/collected vs. declared-but-unverified stay distinguishable', async () => {
    const prepaid = build(baseRow({ status: 'courier_assigned' }), true, false);
    const declared = build(baseRow({ status: 'courier_assigned' }), false, true);
    const prepaidCtx = await prepaid.getDeliveryContext('order-1');
    const declaredCtx = await declared.getDeliveryContext('order-1');
    expect(prepaidCtx.amountToCollect).toBeNull();
    expect(declaredCtx.amountToCollect).toBeNull();
    expect(prepaidCtx.doorTransferDeclared).toBe(false);
    expect(declaredCtx.doorTransferDeclared).toBe(true);
  });
});
