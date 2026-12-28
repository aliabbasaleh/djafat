// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GUEST_CART_KEY, writeGuestCart, readGuestCart, type GuestCart } from '@/lib/guest-cart';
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

/** Money as the page writes it, its spaces made plain (narrow no-break spaces). */
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');
const money = (minor: number) => ({ minor: String(minor), currency: 'XAF' });

/** The public catalogue with its minimums: Chez Fatimé 5 000 FCFA, the others none. */
const CATALOG_WITH_MINIMUMS = CATALOG.map((r) => ({
  ...r,
  minOrder: money(r.id === 'r-fatime' ? 5000 : 0),
}));

/** Two lines: 1 Poulet braisé (Entier) and 2 Frites. */
function twoLines() {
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
          quantity: 1,
          unitPrice: money(3000),
          options: [
            { optionId: 'o-entier', optionGroupId: 'g', name: 'Entier', priceDelta: money(500) },
          ],
        },
        {
          id: 'i-2',
          productId: 'p-frites',
          name: 'Frites',
          quantity: 2,
          unitPrice: money(1000),
          options: [],
        },
      ],
    },
  };
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  fakeApi.catalog.listRestaurants.mockResolvedValue({
    items: CATALOG_WITH_MINIMUMS,
    page: 1,
    limit: 50,
    total: CATALOG_WITH_MINIMUMS.length,
    totalPages: 1,
  });
  fakeApi.addresses.list.mockResolvedValue([MAISON]);
});
afterEach(() => {
  resetBrowser();
});

async function signedInWith(reply: ReturnType<typeof twoLines>, subtotal: number) {
  signIn();
  fakeApi.cart.getCart.mockResolvedValue(reply);
  fakeApi.cart.quote.mockResolvedValue({ ...quoteFor(1, subtotal), subtotal: money(subtotal) });
  render(<PanierPage />);
  await screen.findByRole('heading', { level: 1, name: 'Mon panier' });
}

describe('SPEC-041-03 — /panier d’un client connecté : demander avant de retirer, le minimum', () => {
  it('SPEC-041-03-SC01 — « Retirer » puis « Garder » : la fenêtre nomme le plat, rien ne change', async () => {
    const user = userEvent.setup();
    await signedInWith(twoLines(), 5000);
    await user.click(screen.getAllByRole('button', { name: 'Retirer' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    expect(dialog).toHaveTextContent('Poulet braisé — Entier');
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fakeApi.cart.removeItem).not.toHaveBeenCalled();
    expect(screen.getByText('Poulet braisé')).toBeInTheDocument();
    expect(screen.getByText('Frites')).toBeInTheDocument();
  });

  it('SPEC-041-03-SC02 — « Retirer » confirmé : la ligne part', async () => {
    const user = userEvent.setup();
    await signedInWith(twoLines(), 5000);
    const after = twoLines();
    fakeApi.cart.removeItem.mockImplementation(() => {
      fakeApi.cart.getCart.mockResolvedValue({
        cart: { ...after.cart, items: [after.cart.items[1]!] },
      });
      return Promise.resolve({ cart: null });
    });
    await user.click(screen.getAllByRole('button', { name: 'Retirer' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    expect(fakeApi.cart.removeItem).toHaveBeenCalledWith('i-1');
    await waitFor(() => expect(screen.queryByText('Poulet braisé')).toBeNull());
    expect(screen.getByText('Frites')).toBeInTheDocument();
    // SPEC-041-03 UI: the page stays on screen (no loading) and the focus is back in the cart.
    await waitFor(() =>
      expect(screen.getByRole('main')).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it('SPEC-041-03-SC03 — « − » à 1 propose de retirer ; rien ne part avant « Retirer »', async () => {
    const user = userEvent.setup();
    await signedInWith(twoLines(), 5000);
    const minus = screen.getByRole('button', { name: 'Diminuer la quantité de Poulet braisé' });
    expect(minus).toBeEnabled();
    await user.click(minus);
    expect(await screen.findByRole('dialog', { name: 'Retirer ce plat ?' })).toBeInTheDocument();
    expect(fakeApi.cart.removeItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.updateItem).not.toHaveBeenCalled();
  });

  it('SPEC-041-03-SC04 — « Vider le panier » puis « Garder » : le panier est inchangé', async () => {
    const user = userEvent.setup();
    await signedInWith(twoLines(), 5000);
    await user.click(screen.getByRole('button', { name: 'Vider le panier' }));
    const dialog = await screen.findByRole('dialog', { name: 'Vider le panier ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(screen.getByText('Frites')).toBeInTheDocument();
  });

  it('SPEC-041-03-SC02 — l’échec d’un retrait : la ligne reste, « Impossible de modifier le panier. Réessayez. »', async () => {
    const user = userEvent.setup();
    await signedInWith(twoLines(), 5000);
    fakeApi.cart.removeItem.mockRejectedValue(new Error('offline'));
    await user.click(screen.getAllByRole('button', { name: 'Retirer' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    expect(
      await screen.findByText('Impossible de modifier le panier. Réessayez.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('Poulet braisé')).toBeInTheDocument();
  });

  it('SPEC-041-03-SC09 — client connecté : au retour sur l’onglet, /panier se relit sans repasser par le chargement', async () => {
    await signedInWith(twoLines(), 5000);
    const after = twoLines();
    fakeApi.cart.getCart.mockResolvedValue({
      cart: { ...after.cart, items: [after.cart.items[1]!] },
    });
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    try {
      document.dispatchEvent(new Event('visibilitychange'));
      await waitFor(() => expect(screen.queryByText('Poulet braisé')).toBeNull());
      expect(screen.getByText('Frites')).toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(document, 'visibilityState');
    }
  });

  it('SPEC-041-03-SC05 — 4 500 FCFA pour un minimum de 5 000 : la barre, et « Commander » dit « Il manque 500 FCFA »', async () => {
    await signedInWith(accountCart(1, 4500), 4500);
    expect(await screen.findByText(/Plus que 500.FCFA pour le minimum\./)).toBeInTheDocument();
    const recap = screen.getByRole('complementary', { name: 'Récapitulatif' });
    const button = within(recap).getByRole('button', { name: /Il manque 500.FCFA/ });
    expect(button).toBeDisabled();
    expect(plain(recap.textContent)).toContain('Minimum de commande : 5 000 FCFA');
  });

  it('SPEC-041-03-SC06 — 5 000 FCFA : pas de barre, « Commander » comme aujourd’hui', async () => {
    await signedInWith(accountCart(1, 5000), 5000);
    const recap = screen.getByRole('complementary', { name: 'Récapitulatif' });
    await waitFor(() =>
      expect(within(recap).getByRole('button', { name: 'Commander' })).toBeEnabled(),
    );
    // The restaurant (and its 5 000 FCFA minimum) is known: it is named.
    expect(await screen.findByRole('link', { name: /Chez Fatimé/ })).toBeInTheDocument();
    expect(screen.queryByText(/pour le minimum/)).toBeNull();
  });

  it('SPEC-041-03-SC07 — `minOrder` à 0 : pas de barre', async () => {
    const reply = accountCart(1, 1000);
    await signedInWith({ cart: { ...reply.cart, restaurantId: 'r-sahel' } }, 1000);
    expect(await screen.findByRole('link', { name: /Sahel Grill/ })).toBeInTheDocument();
    expect(screen.queryByText(/pour le minimum/)).toBeNull();
    const recap = screen.getByRole('complementary', { name: 'Récapitulatif' });
    expect(within(recap).getByRole('button', { name: 'Commander' })).toBeEnabled();
  });
});

const FATIME = { id: 'r-fatime', slug: 'chez-fatime', name: 'Chez Fatimé' };
const guest = (frites: number): GuestCart => ({
  restaurant: FATIME,
  items: [
    {
      productId: 'p-poulet',
      name: 'Poulet braisé',
      optionIds: ['o-entier'],
      optionNames: ['Entier'],
      quantity: 1,
      unitPriceMinor: '3500',
    },
    {
      productId: 'p-frites',
      name: 'Frites',
      optionIds: [],
      optionNames: [],
      quantity: frites,
      unitPriceMinor: '500',
    },
  ],
});

describe('SPEC-041-03 — /panier d’un visiteur : les mêmes questions, le même minimum', () => {
  it('SPEC-041-03-SC01 — « Retirer » puis « Garder » ; SPEC-041-03-SC02 — puis « Retirer »', async () => {
    const user = userEvent.setup();
    writeGuestCart(guest(2));
    render(<PanierPage />);
    await screen.findByRole('heading', { level: 1, name: 'Mon panier' });

    await user.click(screen.getAllByRole('button', { name: 'Retirer' })[0]!);
    let dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    expect(dialog).toHaveTextContent('Poulet braisé — Entier');
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(readGuestCart()?.items).toHaveLength(2);

    await user.click(screen.getAllByRole('button', { name: 'Retirer' })[0]!);
    dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    await waitFor(() => expect(screen.queryByText('Poulet braisé')).toBeNull());
    expect(readGuestCart()?.items.map((i) => i.name)).toEqual(['Frites']);
    // SPEC-041-03 UI: « Retirer » left with its line — the focus is back in the cart, not lost.
    await waitFor(() =>
      expect(screen.getByRole('main')).toContainElement(document.activeElement as HTMLElement),
    );
  });

  it('SPEC-041-03-SC08 — un autre onglet change le panier : /panier suit, et « Retirer » ne revient pas au panier d’avant', async () => {
    const user = userEvent.setup();
    writeGuestCart(guest(2));
    render(<PanierPage />);
    await screen.findByRole('heading', { level: 1, name: 'Mon panier' });
    expect(await screen.findByText(/pour le minimum/)).toBeInTheDocument();

    // Another tab writes the browser's cart (3 Frites: 5 000 FCFA, the minimum): this one only hears `storage`.
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest(3)));
    window.dispatchEvent(new StorageEvent('storage', { key: GUEST_CART_KEY }));
    await waitFor(() => expect(screen.queryByText(/pour le minimum/)).toBeNull());

    await user.click(screen.getAllByRole('button', { name: 'Retirer' })[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    await waitFor(() => expect(screen.queryByText('Poulet braisé')).toBeNull());
    expect(readGuestCart()?.items).toEqual([
      expect.objectContaining({ name: 'Frites', quantity: 3 }),
    ]);
  });

  it('SPEC-041-03-SC03 — « − » à 1 propose de retirer ; SPEC-041-03-SC04 — « Vider le panier ? »', async () => {
    const user = userEvent.setup();
    writeGuestCart(guest(2));
    render(<PanierPage />);
    await screen.findByRole('heading', { level: 1, name: 'Mon panier' });

    await user.click(screen.getByRole('button', { name: 'Diminuer la quantité de Poulet braisé' }));
    let dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(readGuestCart()?.items).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Vider le panier' }));
    dialog = await screen.findByRole('dialog', { name: 'Vider le panier ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(readGuestCart()?.items).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Vider le panier' }));
    dialog = await screen.findByRole('dialog', { name: 'Vider le panier ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Vider' }));
    expect(await screen.findByText('Votre panier est vide')).toBeInTheDocument();
    expect(readGuestCart()).toBeNull();
  });

  it('SPEC-041-03-SC05 — 4 500 FCFA pour 5 000 : « Il manque 500 FCFA » ; SPEC-041-03-SC06 — 5 000 : « Commander »', async () => {
    writeGuestCart(guest(2)); // 3 500 + 2 × 500 = 4 500
    const { unmount } = render(<PanierPage />);
    expect(await screen.findByText(/Plus que 500.FCFA pour le minimum\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Il manque 500.FCFA/ })).toBeDisabled();
    expect(screen.queryByRole('link', { name: 'Commander' })).toBeNull();
    unmount();

    writeGuestCart(guest(3)); // 5 000
    render(<PanierPage />);
    expect(await screen.findByRole('link', { name: 'Commander' })).toBeInTheDocument();
    expect(screen.queryByText(/pour le minimum/)).toBeNull();
  });
});
