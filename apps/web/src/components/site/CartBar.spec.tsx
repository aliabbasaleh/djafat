// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GUEST_CART_KEY, writeGuestCart, type GuestCart } from '@/lib/guest-cart';
import { accountCart, fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { CartBar } from './CartBar';

const nav = vi.hoisted(() => ({ pathname: '/restaurants/chez-fatime' }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const FATIME = { id: 'r-fatime', slug: 'chez-fatime', name: 'Chez Fatimé' };
/** 2 dishes for 4 500 FCFA. */
const TWO_DISHES: GuestCart = {
  restaurant: FATIME,
  items: [
    {
      productId: 'p-poulet',
      name: 'Poulet braisé',
      optionIds: ['o-demi'],
      optionNames: ['Demi'],
      quantity: 1,
      unitPriceMinor: '3000',
    },
    {
      productId: 'p-frites',
      name: 'Frites',
      optionIds: [],
      optionNames: [],
      quantity: 1,
      unitPriceMinor: '1500',
    },
  ],
};

/** The bar's name, its spaces made plain (the amount is written with a narrow no-break space). */
const nameOf = (element: HTMLElement) =>
  (element.getAttribute('aria-label') ?? '').replace(/\s/g, ' ');

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.pathname = '/restaurants/chez-fatime';
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-027-04 R6 — la barre « Voir le panier »', () => {
  it('SPEC-027-04-SC06 — 2 plats pour 4 500 FCFA : la page de Chez Fatimé montre « Voir le panier », « 2 », « 4 500 FCFA » et ouvre /panier', async () => {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(TWO_DISHES));
    render(<CartBar />);

    const bar = await screen.findByRole('link', { name: /^Voir le panier/ });
    expect(bar).toHaveAttribute('href', '/panier');
    expect(nameOf(bar)).toBe('Voir le panier, 2 plats, 4 500 FCFA');
    expect(bar).toHaveTextContent('Voir le panier');
    expect(bar).toHaveTextContent('2');
    expect(bar.textContent?.replace(/\s/g, ' ')).toContain('4 500 FCFA');
  });

  it('SPEC-027-04-SC06 — avec un panier vide, la barre n’est pas là', async () => {
    render(<CartBar />);
    await act(async () => {});
    expect(screen.queryByRole('link', { name: /^Voir le panier/ })).toBeNull();
  });

  it('SPEC-027-04 R6 — sur la page d’un plat aussi ; pas sur la liste des restaurants', async () => {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(TWO_DISHES));
    nav.pathname = '/restaurants/chez-fatime/products/p-poulet';
    const { unmount } = render(<CartBar />);
    expect(await screen.findByRole('link', { name: /^Voir le panier/ })).toBeInTheDocument();
    unmount();

    nav.pathname = '/restaurants';
    render(<CartBar />);
    await act(async () => {});
    expect(screen.queryByRole('link', { name: /^Voir le panier/ })).toBeNull();
  });

  it('SPEC-027-04 R6, R7 — le panier du compte d’une cliente connectée, et chaque changement du panier', async () => {
    signIn();
    fakeApi.cart.getCart.mockResolvedValue(accountCart(2, 2250));
    render(<CartBar />);
    const bar = await screen.findByRole('link', { name: /^Voir le panier/ });
    expect(nameOf(bar)).toBe('Voir le panier, 2 plats, 4 500 FCFA');

    fakeApi.cart.getCart.mockResolvedValue(accountCart(3, 2250));
    act(() => {
      window.dispatchEvent(new Event('djafat:cart-changed'));
    });
    expect(nameOf(await screen.findByRole('link', { name: /3 plats/ }))).toBe(
      'Voir le panier, 3 plats, 6 750 FCFA',
    );
  });

  it('SPEC-027-04 R7 — le panier d’un visiteur suit chaque ajout', async () => {
    writeGuestCart(TWO_DISHES);
    render(<CartBar />);
    await screen.findByRole('link', { name: /2 plats/ });

    act(() => {
      writeGuestCart({
        ...TWO_DISHES,
        items: TWO_DISHES.items.map((line) =>
          line.productId === 'p-frites' ? { ...line, quantity: 2 } : line,
        ),
      });
    });
    expect(nameOf(await screen.findByRole('link', { name: /3 plats/ }))).toBe(
      'Voir le panier, 3 plats, 6 000 FCFA',
    );
  });
});
