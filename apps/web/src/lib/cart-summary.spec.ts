import { describe, expect, it } from 'vitest';
import type { Cart } from '@djafat/sdk';
import { cartLabel, dishesText, serverCartSummary } from './cart-summary';

const money = (minor: string) => ({ minor, currency: 'XAF' });

describe('cart-summary — le panier compté (FEAT-027)', () => {
  it('SPEC-027-04-SC06 — le nombre de plats et le total d’un panier du compte, options comprises', () => {
    const cart = {
      id: 'c1',
      restaurantId: 'r1',
      currency: 'XAF',
      status: 'open',
      items: [
        {
          id: 'i1',
          productId: 'p1',
          name: 'Poulet braisé',
          quantity: 1,
          unitPrice: money('3500'),
          options: [
            { optionId: 'o1', optionGroupId: 'g1', name: 'Entier', priceDelta: money('500') },
          ],
        },
        {
          id: 'i2',
          productId: 'p2',
          name: 'Frites',
          quantity: 2,
          unitPrice: money('1000'),
          options: [],
        },
      ],
    } as Cart;
    expect(serverCartSummary(cart)).toEqual({ count: 3, totalMinor: 6000n });
    expect(serverCartSummary(null)).toEqual({ count: 0, totalMinor: 0n });
  });

  it('SPEC-027-01 R5 — le nom du bouton du panier', () => {
    expect(cartLabel(0)).toBe('Panier, vide');
    expect(cartLabel(1)).toBe('Panier, 1 plat');
    expect(cartLabel(2)).toBe('Panier, 2 plats');
    expect(dishesText(3)).toBe('3 plats');
  });
});
