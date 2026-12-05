import { describe, expect, it, vi } from 'vitest';
import {
  RESTAURANT_TABS,
  newOrdersLabel,
  readNewOrders,
  restaurantContext,
  restaurantNav,
} from './restaurant-nav';

const commandes = (newOrders: number | null) => restaurantNav(newOrders)[0]!.items[0]!;

describe('restaurant-nav — le menu de la console restaurant (FEAT-026)', () => {
  it('SPEC-026-02-SC01 — les entrées dans leur ordre, avec leurs icônes, et les trois onglets', () => {
    const items = restaurantNav(null).flatMap((group) => group.items);
    expect(items.map((item) => [item.label, item.href, item.icon])).toEqual([
      ['Commandes', '/restaurant', 'receipt-text'],
      ['Menu', '/restaurant/menu', 'book-open'],
      ['Historique', '/restaurant/history', 'history'],
      ['Horaires', '/restaurant/hours', 'clock'],
      ['Relevé', '/restaurant/wallet', 'wallet'],
      ['Profil', '/restaurant/profile', 'store'],
      ['Papiers', '/restaurant/papers', 'file-text'],
      ['Support', '/restaurant/support', 'circle-question-mark'],
    ]);
    // « Commandes » is the console's home: it is lit on its own address only.
    expect(items[0]!.exact).toBe(true);
    // R1: the short names are the same as the names.
    expect(items.every((item) => item.shortLabel === undefined)).toBe(true);
    expect(RESTAURANT_TABS).toEqual(['/restaurant', '/restaurant/menu', '/restaurant/history']);
  });

  it("SPEC-026-02-SC02 — l'état du restaurant : quatre libellés, lien vers Profil ; vert pour « Ouvert »", () => {
    const status = (availability: 'OPEN' | 'CLOSED' | 'PAUSED' | 'UNAVAILABLE') =>
      restaurantContext({ name: 'Chez Fatimé', availability }).status;
    expect(status('OPEN')).toEqual({
      label: 'Ouvert',
      tone: 'success',
      href: '/restaurant/profile',
    });
    expect(status('CLOSED')).toEqual({
      label: 'Fermé',
      tone: 'neutral',
      href: '/restaurant/profile',
    });
    expect(status('PAUSED')).toEqual({
      label: 'En pause',
      tone: 'neutral',
      href: '/restaurant/profile',
    });
    expect(status('UNAVAILABLE')).toEqual({
      label: 'Indisponible',
      tone: 'neutral',
      href: '/restaurant/profile',
    });
    expect(restaurantContext({ name: 'Chez Fatimé', availability: 'OPEN' }).title).toBe(
      'Chez Fatimé',
    );
  });

  it('SPEC-026-02 R2 — tant que le restaurant n’est pas lu, ou en erreur : « Restaurant », sans état', () => {
    expect(restaurantContext(null)).toEqual({ title: 'Restaurant' });
  });

  it('SPEC-026-02-SC03 — le nombre de commandes nouvelles : le `total` des commandes « placed »', async () => {
    const list = vi.fn().mockResolvedValue({ items: [{}], page: 1, limit: 1, total: 2 });
    await expect(readNewOrders({ orders: { list } })).resolves.toBe(2);
    expect(list).toHaveBeenCalledWith({ status: 'placed', limit: 1 });

    const badge = commandes(2).badge!;
    expect(badge.count).toBe(2);
    expect(badge.label(2)).toBe('2 nouvelles commandes');
    expect(newOrdersLabel(1)).toBe('1 nouvelle commande');
    expect(newOrdersLabel(12)).toBe('12 nouvelles commandes');
    // Only « Commandes » carries a counter.
    expect(
      restaurantNav(2)[0]!
        .items.slice(1)
        .every((item) => item.badge === undefined),
    ).toBe(true);
  });

  it('SPEC-026-02-SC05 — une lecture qui échoue ne donne pas de nombre, et aucun message', async () => {
    const list = vi.fn().mockRejectedValue(new Error('réseau'));
    await expect(readNewOrders({ orders: { list } })).resolves.toBeNull();
    // A reply without a usable total gives no number either.
    const odd = vi.fn().mockResolvedValue({ items: [], page: 1, limit: 1, total: 'deux' });
    await expect(readNewOrders({ orders: { list: odd } })).resolves.toBeNull();
    expect(commandes(null).badge!.count).toBeNull();
  });
});
