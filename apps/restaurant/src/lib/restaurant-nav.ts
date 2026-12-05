import type { RestaurantAvailability, RestaurantProfile } from '@djafat/sdk';
import type { AppShellStatus, ShellNavGroup, ShellNavItem } from '@djafat/ui';

/**
 * FEAT-026 (SPEC-026-02): what the console's menu shows — its entries, the restaurant's name and
 * state, the number of new orders. The menu itself is `AppShell` of the kit, which reads nothing.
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

/** R2: green when open; the word is always written, the colour never stands alone. */
const AVAILABILITY: Record<RestaurantAvailability, AppShellStatus> = {
  OPEN: { label: 'Ouvert', tone: 'success', href: PROFILE },
  CLOSED: { label: 'Fermé', tone: 'neutral', href: PROFILE },
  PAUSED: { label: 'En pause', tone: 'neutral', href: PROFILE },
  UNAVAILABLE: { label: 'Indisponible', tone: 'neutral', href: PROFILE },
};

/** R2: the restaurant's name and state; « Restaurant » without a state until it is read, or on error. */
export function restaurantContext(
  profile: Pick<RestaurantProfile, 'name' | 'availability'> | null,
): { readonly title: string; readonly status?: AppShellStatus | undefined } {
  if (!profile) return { title: 'Restaurant' };
  return { title: profile.name, status: AVAILABILITY[profile.availability] };
}

/** The one read the counter needs (`api.restaurant` fits it). */
export interface NewOrdersReader {
  readonly orders: {
    readonly list: (params: {
      status: string;
      limit: number;
    }) => Promise<{ readonly total: unknown }>;
  };
}

/** R3, R5: the `total` of the orders waiting for the kitchen; `null` on error — no message. */
export async function readNewOrders(client: NewOrdersReader): Promise<number | null> {
  try {
    const page = await client.orders.list({ status: 'placed', limit: 1 });
    return typeof page.total === 'number' && Number.isInteger(page.total) ? page.total : null;
  } catch {
    return null;
  }
}
