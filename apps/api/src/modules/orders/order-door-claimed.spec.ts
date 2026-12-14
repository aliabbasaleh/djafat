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

describe('OrdersService.markDoorClaimed — payment.door_claimed (B-10)', () => {
  it('writes a same-status marker row on the first claim', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const findUnique = vi.fn().mockResolvedValue({ status: 'on_the_way' });
    const create = vi.fn().mockResolvedValue({});
    const orders = build({
      orderStatusHistory: { findFirst, create },
      order: { findUnique },
    });

    await orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' });

    expect(findFirst).toHaveBeenCalledWith({
      where: { orderId: 'o-1', reason: 'payment.door_claimed:p-1' },
      select: { id: true },
    });
    expect(create).toHaveBeenCalledWith({
      data: {
        orderId: 'o-1',
        fromStatus: 'on_the_way',
        toStatus: 'on_the_way',
        reason: 'payment.door_claimed:p-1',
      },
    });
  });

  it('is idempotent on replay: a second claim for the same payment writes nothing', async () => {
    const findFirst = vi.fn().mockResolvedValue({ id: 'hist-already' });
    const findUnique = vi.fn();
    const create = vi.fn();
    const orders = build({
      orderStatusHistory: { findFirst, create },
      order: { findUnique },
    });

    await orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' });

    expect(findUnique).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('a now-missing order (should not happen) is a no-op, never a crash', async () => {
    const findFirst = vi.fn().mockResolvedValue(null);
    const findUnique = vi.fn().mockResolvedValue(null);
    const create = vi.fn();
    const orders = build({
      orderStatusHistory: { findFirst, create },
      order: { findUnique },
    });

    await orders.markDoorClaimed({ orderId: 'o-1', paymentId: 'p-1' });

    expect(create).not.toHaveBeenCalled();
  });
});
