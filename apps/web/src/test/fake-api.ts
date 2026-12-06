import { vi } from 'vitest';
import { clearSession, setSession } from '@/lib/auth-storage';

/**
 * FEAT-027: a fake of the site's `api` for component tests — only the calls the bar, the cart, the
 * orders and the Compte page make. A test file mocks `@/lib/api` with it:
 *
 *   vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));
 *
 * and calls `resetFakeApi()` before each test.
 */
export const fakeApi = {
  addresses: { list: vi.fn(), setDefault: vi.fn() },
  cart: { getCart: vi.fn(), clear: vi.fn(), addItem: vi.fn() },
  notifications: { unreadCount: vi.fn(), list: vi.fn(), markRead: vi.fn() },
  orders: { listMine: vi.fn(), get: vi.fn() },
  catalog: { listRestaurants: vi.fn(), listCategories: vi.fn() },
  auth: { methods: vi.fn(), signOut: vi.fn(), neighbourhoods: vi.fn() },
};

/** The public catalogue of the tests: three restaurants, three categories. */
export const CATALOG = [
  { id: 'r-fatime', slug: 'chez-fatime', name: 'Chez Fatimé', availability: 'OPEN' },
  { id: 'r-pizza', slug: 'pizza-ndjam', name: 'Pizza N’Djam', availability: 'CLOSED' },
  { id: 'r-sahel', slug: 'sahel-grill', name: 'Sahel Grill', availability: 'OPEN' },
] as const;
export const CATEGORIES = [
  { name: 'Pizzas', restaurantCount: 2 },
  { name: 'Grillades', restaurantCount: 3 },
  { name: 'Boissons', restaurantCount: 1 },
] as const;

export function resetFakeApi(): void {
  for (const group of Object.values(fakeApi)) {
    for (const fn of Object.values(group)) fn.mockReset();
  }
  fakeApi.addresses.list.mockResolvedValue([]);
  fakeApi.addresses.setDefault.mockResolvedValue({});
  fakeApi.cart.getCart.mockResolvedValue({ cart: null });
  fakeApi.cart.clear.mockResolvedValue({ cart: null });
  fakeApi.cart.addItem.mockResolvedValue({});
  fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 0 });
  fakeApi.notifications.list.mockResolvedValue({ items: [], page: 1, limit: 10, total: 0 });
  fakeApi.notifications.markRead.mockResolvedValue({});
  fakeApi.orders.listMine.mockResolvedValue({ items: [], page: 1, limit: 20, total: 0 });
  fakeApi.catalog.listRestaurants.mockResolvedValue({
    items: CATALOG,
    page: 1,
    limit: 50,
    total: CATALOG.length,
    totalPages: 1,
  });
  fakeApi.catalog.listCategories.mockResolvedValue(CATEGORIES);
  fakeApi.auth.methods.mockResolvedValue({ methods: null });
  fakeApi.auth.signOut.mockResolvedValue({ revoked: true });
  fakeApi.auth.neighbourhoods.mockResolvedValue({ neighbourhoods: [] });
}

/** The test customer of the private environment. */
export const HAWA = {
  id: 'u-hawa',
  phone: '+23566555407',
  fullName: 'Hawa Oumar',
  roles: ['customer'],
} as const;

/** A signed-in session in this browser (the site's own storage). */
export function signIn(
  user: { id: string; phone: string; fullName: string | null; roles: readonly string[] } = HAWA,
): void {
  setSession({ access: 'access-token', refresh: 'refresh-token', user });
}

/** No session, no browser cart, no notice kept. */
export function resetBrowser(): void {
  clearSession();
  window.localStorage.clear();
  window.sessionStorage.clear();
}

/** An account cart with `count` dishes at `unitMinor` each. */
export function accountCart(count: number, unitMinor: number) {
  return {
    cart: {
      id: 'c-1',
      restaurantId: 'r-fatime',
      currency: 'XAF',
      status: 'active',
      items: [
        {
          id: 'i-1',
          productId: 'p-poulet',
          name: 'Poulet braisé',
          quantity: count,
          unitPrice: { minor: String(unitMinor), currency: 'XAF' },
          options: [],
        },
      ],
    },
  };
}
