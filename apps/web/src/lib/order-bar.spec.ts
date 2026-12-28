import { describe, expect, it } from 'vitest';
import type { CustomerOrderSummary, OrderStatus } from '@djafat/sdk';
import {
  NAVIGATION_REREAD_MS,
  followedOrderId,
  isTrackingPage,
  orderBarView,
  rereadOnNavigation,
} from './order-bar';

/** FEAT-042 (SPEC-042-02): what the « Commande en cours » bar says, where it leads, when it reads. */

function order(id: string, status: OrderStatus): CustomerOrderSummary {
  return {
    id,
    code: `DJF-${id}`,
    status,
    total: { minor: '3800', currency: 'XAF' },
    restaurantId: 'r-fatime',
    items: [{ name: 'Frites', quantity: 2, options: [] }],
    createdAt: '2026-12-19T11:00:00Z',
    placedAt: '2026-12-19T11:00:00Z',
    deliveredAt: null,
  };
}

describe('order-bar — la barre « Commande en cours » (FEAT-042)', () => {
  it('SPEC-042-02-SC01 — une commande en route : son étape, vers son suivi', () => {
    expect(orderBarView([order('a', 'on_the_way'), order('b', 'delivered')])).toEqual({
      kind: 'one',
      text: 'Commande en cours · En route',
      href: '/commandes/a',
    });
  });

  it('SPEC-042-02-SC01 — chaque étape en cours a son mot court', () => {
    const words: Partial<Record<OrderStatus, string>> = {
      placed: 'Commande reçue',
      confirmed: 'Acceptée',
      preparing: 'En préparation',
      ready: 'Prête',
      courier_assigned: 'Livreur trouvé',
      picked_up: 'En route',
      on_the_way: 'En route',
    };
    for (const [status, word] of Object.entries(words)) {
      expect(orderBarView([order('a', status as OrderStatus)])).toMatchObject({
        text: `Commande en cours · ${word}`,
      });
    }
  });

  it('SPEC-042-02-SC02 — une commande à payer : « Paiement à choisir »', () => {
    expect(orderBarView([order('a', 'awaiting_payment')])).toMatchObject({
      text: 'Commande en cours · Paiement à choisir',
      href: '/commandes/a',
    });
  });

  it('SPEC-042-02-SC03 — deux commandes en cours : leur nombre, vers la liste', () => {
    expect(
      orderBarView([order('a', 'ready'), order('b', 'delivered'), order('c', 'placed')]),
    ).toEqual({ kind: 'many', text: '2 commandes en cours', href: '/commandes' });
  });

  it('SPEC-042-02-SC06 — aucune commande en cours (livrées, annulées, brouillon) : pas de barre', () => {
    expect(orderBarView([])).toBeNull();
    expect(
      orderBarView([
        order('a', 'delivered'),
        order('b', 'cancelled'),
        order('c', 'rejected'),
        order('d', 'expired'),
        order('e', 'draft'),
      ]),
    ).toBeNull();
  });

  it('SPEC-042-02-SC04 — les pages de suivi n’ont pas la barre, les autres l’ont', () => {
    expect(isTrackingPage('/commandes/0b6f3c1e-8d2a-4c1b-9a77-1f2e3d4c5b6a')).toBe(true);
    expect(isTrackingPage('/commandes/abc/')).toBe(true);
    for (const path of ['/commandes', '/commandes/', '/', '/restaurants', '/panier', '/compte']) {
      expect(isTrackingPage(path)).toBe(false);
    }
  });

  it('SPEC-042-02-SC07 — la barre suit la plus récente des commandes en cours', () => {
    expect(
      followedOrderId([order('a', 'delivered'), order('b', 'ready'), order('c', 'placed')]),
    ).toBe('b');
    expect(followedOrderId([order('a', 'delivered')])).toBeNull();
  });

  it('SPEC-042-02-SC11 — un changement de page relit au plus toutes les 15 s', () => {
    expect(NAVIGATION_REREAD_MS).toBe(15_000);
    const move = (lastReadAt: number | null, now: number) =>
      rereadOnNavigation({ previousPath: '/restaurants', pathname: '/panier', lastReadAt, now });
    expect(move(null, 1_000)).toBe(true);
    expect(move(1_000, 11_000)).toBe(false);
    expect(move(1_000, 16_000)).toBe(true);
    // The session read in the browser, on the same page: the first read.
    expect(
      rereadOnNavigation({
        previousPath: '/panier',
        pathname: '/panier',
        lastReadAt: null,
        now: 1,
      }),
    ).toBe(true);
  });

  it('SPEC-042-02-SC12 — quitter une page de suivi relit toujours, même avant 15 s', () => {
    expect(
      rereadOnNavigation({
        previousPath: '/commandes/o-9',
        pathname: '/restaurants',
        lastReadAt: 1_000,
        now: 4_000,
      }),
    ).toBe(true);
  });

  it('SPEC-042-02-SC04 — sur une page de suivi, la barre ne lit rien (elle ne s’y montre pas)', () => {
    for (const previousPath of [null, '/restaurants', '/commandes/o-1']) {
      expect(
        rereadOnNavigation({ previousPath, pathname: '/commandes/o-2', lastReadAt: null, now: 1 }),
      ).toBe(false);
    }
  });
});
