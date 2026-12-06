import { describe, expect, it } from 'vitest';
import type { CustomerOrderSummary } from '@djafat/sdk';
import { dishesLine, orderStatusLabel, splitOrders } from './my-orders';

const order = (id: string, status: CustomerOrderSummary['status']): CustomerOrderSummary => ({
  id,
  code: `DJF-${id}`,
  status,
  total: { minor: '4500', currency: 'XAF' },
  restaurantId: 'r1',
  items: [
    { name: 'Poulet braisé', quantity: 1, options: ['Demi'] },
    { name: 'Frites', quantity: 2, options: [] },
  ],
  createdAt: '2026-12-05T10:00:00.000Z',
  placedAt: '2026-12-05T10:00:00.000Z',
  deliveredAt: null,
});

describe('my-orders — « Mes commandes » (FEAT-027)', () => {
  it('SPEC-027-05-SC01 — en cours, puis passées ; les brouillons nulle part', () => {
    const { current, past } = splitOrders([
      order('a', 'confirmed'),
      order('b', 'delivered'),
      order('c', 'cancelled'),
      order('d', 'draft'),
      order('e', 'cancelled'),
      order('f', 'on_the_way'),
      order('g', 'expired'),
      order('h', 'rejected'),
      order('i', 'awaiting_payment'),
    ]);
    expect(current.map((o) => o.id)).toEqual(['a', 'f', 'i']);
    expect(past.map((o) => o.id)).toEqual(['b', 'c', 'e', 'g', 'h']);
  });

  it('SPEC-027-05 R2, R3 — les états, en court', () => {
    expect(
      (
        [
          'placed',
          'confirmed',
          'preparing',
          'ready',
          'courier_assigned',
          'picked_up',
          'on_the_way',
          'awaiting_payment',
          'delivered',
          'cancelled',
          'rejected',
          'expired',
        ] as const
      ).map(orderStatusLabel),
    ).toEqual([
      'Commande reçue',
      'Acceptée',
      'En préparation',
      'Prête',
      'Livreur trouvé',
      'En route',
      'En route',
      'À payer',
      'Livrée',
      'Annulée',
      'Refusée',
      'Expirée',
    ]);
  });

  it('SPEC-027-05 R2 — les plats d’une commande, en une ligne', () => {
    expect(dishesLine(order('a', 'confirmed').items)).toBe('1× Poulet braisé, 2× Frites');
  });
});
