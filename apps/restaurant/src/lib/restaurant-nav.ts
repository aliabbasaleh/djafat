import type { RestaurantProfile } from '@djafat/sdk';
import type { ShellNavGroup, ShellNavItem } from '@djafat/ui';

/**
 * FEAT-026 (SPEC-026-02): what the console's menu shows — its entries and the restaurant's name.
 * Its state and the number of new orders come from the console itself since FEAT-032
 * (`lib/pause.ts`, `lib/console-orders.ts`; SPEC-026-02 v3). The menu is `AppShell` of the kit.
 */

const HOME = '/restaurant';
const PROFILE = '/restaurant/profile';

/** R1: in this order. « Commandes » is the console's home, lit on its own address only. */
const ENTRIES: readonly ShellNavItem[] = [
  { label: 'Commandes', href: HOME, exact: true, icon: 'receipt-text' },
  { label: 'Menu', href: '/restaurant/menu', icon: 'book-open' },
  { label: 'Historique', href: '/restaurant/history', icon: 'history' },
  { label: 'Horaires', href: '/restaurant/hours', icon: 'clock' },
  { label: 'Relevé', href: '/restaurant/wallet', icon: 'wallet' },
  { label: 'Profil', href: PROFILE, icon: 'store' },
  // FEAT-022 (SPEC-022-05 R1, SPEC-022-07 R6): papers and the payments' Mobile Money number.
  { label: 'Papiers', href: '/restaurant/papers', icon: 'file-text' },
  { label: 'Support', href: '/restaurant/support', icon: 'circle-question-mark' },
];

/** The phone's tabs; the other entries are behind « Plus ». */
export const RESTAURANT_TABS: readonly string[] = [HOME, '/restaurant/menu', '/restaurant/history'];

/** R3: how the counter of « Commandes » is read. */
export function newOrdersLabel(count: number): string {
  return count === 1 ? '1 nouvelle commande' : `${count} nouvelles commandes`;
}

/** The entries, « Commandes » carrying the number of new orders (none when it is unknown). */
export function restaurantNav(newOrders: number | null): readonly ShellNavGroup[] {
  return [
    {
      items: ENTRIES.map((item) =>
        item.href === HOME ? { ...item, badge: { count: newOrders, label: newOrdersLabel } } : item,
      ),
    },
  ];
}

/**
 * R2 (SPEC-026-02 v3): the restaurant's name, « Restaurant » until it is read or on error. Its state
 * is the console's pause switch since FEAT-032 (SPEC-032-04 R1, `lib/pause.ts`), no longer a link.
 */
export function restaurantContext(profile: Pick<RestaurantProfile, 'name'> | null): {
  readonly title: string;
} {
  return { title: profile ? profile.name : 'Restaurant' };
}
