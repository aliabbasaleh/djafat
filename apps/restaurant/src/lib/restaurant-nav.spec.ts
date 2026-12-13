import { describe, expect, it } from 'vitest';
import {
  RESTAURANT_TABS,
  newOrdersLabel,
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

  it('SPEC-026-02 R2 (v3) — le nom du restaurant ; son état est l’interrupteur de pause (SPEC-032-04)', () => {
    expect(restaurantContext({ name: 'Chez Fatimé' })).toEqual({ title: 'Chez Fatimé' });
  });

  it('SPEC-026-02 R2 — tant que le restaurant n’est pas lu, ou en erreur : « Restaurant », sans état', () => {
    expect(restaurantContext(null)).toEqual({ title: 'Restaurant' });
  });

  // v3 (DOC-05): the number comes from the console's own reading of its orders (SPEC-032-02 R1, R6),
  // no longer from `readNewOrders`; the badge on « Commandes » is unchanged.
  it('SPEC-026-02-SC03 — « Commandes » porte le nombre de commandes nouvelles, lu « 2 nouvelles commandes »', () => {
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

  it('SPEC-026-02-SC05 — sans nombre lu, « Commandes » n’a pas de compteur', () => {
    expect(commandes(null).badge!.count).toBeNull();
  });
});
