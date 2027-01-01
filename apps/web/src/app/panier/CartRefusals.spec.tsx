// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { RESTAURANT_GONE } from '@/lib/cart-refusal';
import { writeGuestCart } from '@/lib/guest-cart';
import {
  CATALOG,
  MAISON,
  accountCart,
  fakeApi,
  quoteFor,
  resetBrowser,
  resetFakeApi,
  signIn,
} from '@/test/fake-api';
import PanierPage from './page';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-03, audit FE-20).

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/panier',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));
vi.mock('@/lib/realtime', () => ({ useRoomRealtime: () => 'live' }));

const CLOSED_TEXT =
  'Chez Fatimé est fermé pour le moment. Votre panier est gardé : vous pourrez commander dès sa réouverture.';
const refused = (code: string, details?: unknown) =>
  new ApiClientError({ status: 409, code: code as never, message: 'Said in English.', details });

/** Chez Fatimé's state in the public list, which the site keeps for a while. */
function restaurantIs(availability: 'OPEN' | 'CLOSED') {
  fakeApi.catalog.listRestaurants.mockResolvedValue({
    items: CATALOG.map((r) => (r.id === 'r-fatime' ? { ...r, availability } : r)),
    page: 1,
    limit: 50,
    total: CATALOG.length,
    totalPages: 1,
  });
}
/** Ten minutes on: what an earlier test read is old, and read again. */
let now = Date.parse('2027-01-01T12:00:00Z');
const later = () => vi.setSystemTime((now += 10 * 60_000));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  later();
  resetFakeApi();
  resetBrowser();
  nav.router.push.mockReset();
  restaurantIs('OPEN');
  fakeApi.cart.getCart.mockResolvedValue(accountCart(2, 2000));
  fakeApi.cart.quote.mockResolvedValue(quoteFor(2, 2000));
  fakeApi.addresses.list.mockResolvedValue([MAISON]);
});
afterEach(() => {
  resetBrowser();
  vi.useRealTimers();
});

async function renderCart() {
  render(<PanierPage />);
  return screen.findByRole('heading', { level: 1, name: 'Mon panier' });
}

describe('SPEC-051-03 — le panier dit ce qui bloque, et comment continuer', () => {
  it('SPEC-051-03-SC05 — un plat épuisé : nommé, marqué dans la liste, et « Retirer » à côté du message', async () => {
    signIn();
    fakeApi.cart.quote.mockRejectedValue(refused('CART_ITEM_UNAVAILABLE', { cartItemId: 'i-1' }));
    const user = userEvent.setup();
    await renderCart();

    expect(
      await screen.findByText(
        'Poulet braisé n’est plus disponible. Retirez ce plat du panier pour commander.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('À retirer pour commander')).toBeInTheDocument();
    expect(screen.queryByText('Said in English.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Commander' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Retirer Poulet braisé' }));
    const question = await screen.findByRole('dialog');
    fakeApi.cart.getCart.mockResolvedValue({ cart: null });
    await user.click(within(question).getByRole('button', { name: 'Retirer' }));
    await waitFor(() => expect(fakeApi.cart.removeItem).toHaveBeenCalledWith('i-1'));
  });

  it('SPEC-051-03-SC06 — épuisé au moment de commander : dit une seule fois, près de « Commander »', async () => {
    signIn();
    fakeApi.orders.create.mockRejectedValue(
      refused('CART_ITEM_UNAVAILABLE', { cartItemId: 'i-1' }),
    );
    const user = userEvent.setup();
    await renderCart();
    await user.click(await screen.findByRole('button', { name: 'Commander' }));

    expect(await screen.findByText('Commande impossible')).toBeInTheDocument();
    fakeApi.cart.quote.mockRejectedValue(refused('CART_ITEM_UNAVAILABLE', { cartItemId: 'i-1' }));
    act(() => {
      window.dispatchEvent(new Event('djafat:cart-changed'));
    });
    await waitFor(() =>
      expect(
        screen.getAllByText(
          'Poulet braisé n’est plus disponible. Retirez ce plat du panier pour commander.',
        ),
      ).toHaveLength(1),
    );
    expect(screen.getByRole('button', { name: 'Retirer Poulet braisé' })).toBeInTheDocument();
  });

  it('SPEC-051-03-SC07 — restaurant fermé : dit avant de commander ; « Commander » revient seul à l’ouverture', async () => {
    signIn();
    restaurantIs('CLOSED');
    await renderCart();
    expect(await screen.findByText(CLOSED_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restaurant fermé' })).toBeDisabled();

    restaurantIs('OPEN');
    later();
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await screen.findByRole('button', { name: 'Commander' })).toBeEnabled();
    expect(screen.queryByText(CLOSED_TEXT)).toBeNull();
  });

  it('SPEC-051-03-SC08 — il ferme pendant la commande : le même message, pas « vérifiez votre panier »', async () => {
    signIn();
    fakeApi.orders.create.mockRejectedValue(refused('RESTAURANT_CLOSED'));
    const user = userEvent.setup();
    await renderCart();
    const order = await screen.findByRole('button', { name: 'Commander' });
    restaurantIs('CLOSED');
    later();
    await user.click(order);
    expect(await screen.findByText(CLOSED_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restaurant fermé' })).toBeDisabled();
    expect(screen.queryByText(/Vérifiez votre panier/)).toBeNull();
  });

  it('SPEC-051-03-SC09 — introuvable : l’adresse, ou le restaurant quand le panier ne le trouve plus', async () => {
    signIn();
    fakeApi.orders.create.mockRejectedValue(refused('NOT_FOUND'));
    const user = userEvent.setup();
    await renderCart();
    await user.click(await screen.findByRole('button', { name: 'Commander' }));
    expect(
      await screen.findByText('Cette adresse n’existe plus — choisissez-en une autre.'),
    ).toBeInTheDocument();

    fakeApi.cart.quote.mockRejectedValue(refused('NOT_FOUND'));
    await user.click(screen.getByRole('button', { name: 'Commander' }));
    expect(await screen.findByText(RESTAURANT_GONE)).toBeInTheDocument();
  });

  it('SPEC-051-03-SC10 — le visiteur le lit aussi, avant de se connecter', async () => {
    restaurantIs('CLOSED');
    writeGuestCart({
      restaurant: { id: 'r-fatime', name: 'Chez Fatimé', slug: 'chez-fatime' },
      items: [
        {
          productId: 'p-poulet',
          name: 'Poulet braisé',
          optionIds: [],
          optionNames: [],
          quantity: 1,
          unitPriceMinor: '2000',
        },
      ],
    });
    await renderCart();
    expect(await screen.findByText(CLOSED_TEXT)).toBeInTheDocument();
  });
});
