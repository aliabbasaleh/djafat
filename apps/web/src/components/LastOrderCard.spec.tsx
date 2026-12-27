// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { isAuthenticated } from '@/lib/auth-storage';
import { takeHandoverNotice } from '@/lib/cart-handover';
import {
  accountCart,
  fakeApi,
  offerProducts,
  productDetail,
  resetBrowser,
  resetFakeApi,
  signIn,
} from '@/test/fake-api';
import { LastOrderCard } from './LastOrderCard';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const CARD = 'Votre dernière commande';
const NOTHING_LEFT = 'Les plats de cette commande ne sont plus proposés.';

/** SPEC-043-03's order: 2 × Frites and 1 × Jus de bissap, delivered. */
function delivered(restaurantId = 'r-fatime') {
  return {
    id: 'o-derniere',
    code: 'DJF-4001',
    status: 'delivered',
    total: { minor: '3500', currency: 'XAF' },
    restaurantId,
    items: [
      { name: 'Frites', quantity: 2, options: [] },
      { name: 'Jus de bissap', quantity: 1, options: ['Glacé'] },
    ],
    createdAt: '2026-12-18T11:00:00Z',
    placedAt: '2026-12-18T11:00:00Z',
    deliveredAt: '2026-12-18T11:40:00Z',
  };
}

/** Its detail, as « Recommander » reads it (SPEC-043-02 R3: the ids, never the names). */
const DETAIL = {
  id: 'o-derniere',
  items: [
    { productId: 'p-frites', name: 'Frites', quantity: 2, options: [] },
    {
      productId: 'p-bissap',
      name: 'Jus de bissap',
      quantity: 1,
      options: [{ optionId: 'o-glace' }],
    },
  ],
};

function offerBoth() {
  offerProducts([
    productDetail('p-frites'),
    productDetail('p-bissap', { options: [{ id: 'o-glace' }] }),
  ]);
}

function onePage(items: ReturnType<typeof delivered>[]) {
  return { items, page: 1, limit: 1, total: items.length };
}

/** Lets the reads (orders, then the public list) answer before checking that nothing shows. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.router.push.mockReset();
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-043-03 — « Votre dernière commande » sur l’accueil', () => {
  it('SPEC-043-03-SC01 — la dernière commande livrée : « Chez Fatimé », « 2× Frites, 1× Jus de bissap », « Recommander »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    expect(within(card).getByRole('heading', { level: 2, name: CARD })).toBeInTheDocument();
    expect(card).toHaveTextContent('Chez Fatimé');
    expect(card).toHaveTextContent('2× Frites, 1× Jus de bissap');
    expect(within(card).getByRole('button', { name: 'Recommander' })).toBeInTheDocument();
    // R1, point 2: one order, the most recent delivered one.
    expect(fakeApi.orders.listMine).toHaveBeenCalledWith({
      status: 'delivered',
      page: 1,
      limit: 1,
    });
  });

  it('SPEC-043-03-SC02 — restaurant fermé : « Fermé pour le moment », pas de bouton « Recommander »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered('r-pizza')]));
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    expect(card).toHaveTextContent('Pizza N’Djam');
    expect(card).toHaveTextContent('Fermé pour le moment');
    expect(within(card).queryByRole('button', { name: 'Recommander' })).toBeNull();
  });

  it('SPEC-043-03-SC03 — un visiteur : pas de carte, et ses commandes ne sont pas lues', async () => {
    render(<LastOrderCard />);
    await settle();
    expect(screen.queryByRole('region', { name: CARD })).toBeNull();
    expect(fakeApi.orders.listMine).not.toHaveBeenCalled();
  });

  it('SPEC-043-03-SC03 — un client sans commande livrée : pas de carte, aucun message', async () => {
    signIn();
    render(<LastOrderCard />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalled());
    await settle();
    expect(screen.queryByRole('region', { name: CARD })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('SPEC-043-03-SC03 — le restaurant de la commande n’est plus dans la liste publique : pas de carte', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered('r-parti')]));
    const { unmount } = render(<LastOrderCard />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalled());
    await settle();
    expect(screen.queryByRole('region', { name: CARD })).toBeNull();

    // The control: the same reads with a listed restaurant do show the card — the absence above
    // comes from « r-parti », not from a public list that was never read.
    unmount();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered('r-fatime')]));
    render(<LastOrderCard />);
    expect(await screen.findByRole('region', { name: CARD })).toBeInTheDocument();
  });

  it('SPEC-043-03-SC03 — la lecture des commandes échoue : pas de carte, aucun message', async () => {
    signIn();
    fakeApi.orders.listMine.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    render(<LastOrderCard />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalled());
    await settle();
    expect(screen.queryByRole('region', { name: CARD })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('SPEC-043-03 « Erreurs » — la session a expiré (401) : pas de carte, la session est effacée', async () => {
    signIn();
    fakeApi.orders.listMine.mockRejectedValue(
      new ApiClientError({ status: 401, code: 'UNAUTHENTICATED', message: 'expired' }),
    );
    render(<LastOrderCard />);
    await waitFor(() => expect(isAuthenticated()).toBe(false));
    expect(screen.queryByRole('region', { name: CARD })).toBeNull();
  });

  it('SPEC-043-03-SC04 — panier vide : « Recommander » remet les plats au panier et ouvre /panier', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    fakeApi.orders.get.mockResolvedValue(DETAIL);
    offerBoth();
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    await user.click(within(card).getByRole('button', { name: 'Recommander' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/panier'));
    expect(fakeApi.orders.get).toHaveBeenCalledWith('o-derniere');
    expect(fakeApi.cart.addItem).toHaveBeenNthCalledWith(1, {
      productId: 'p-frites',
      quantity: 2,
      selectedOptionIds: [],
      replaceCart: true,
    });
    expect(fakeApi.cart.addItem).toHaveBeenNthCalledWith(2, {
      productId: 'p-bissap',
      quantity: 1,
      selectedOptionIds: ['o-glace'],
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    // Every dish went back: /panier names none (no notice is kept).
    expect(takeHandoverNotice()).toBeNull();
  });

  it('SPEC-043-03-SC05 — panier plein, « Annuler » : la question a été posée, rien n’a changé le panier, l’accueil reste', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    fakeApi.cart.getCart.mockResolvedValue(accountCart(1, 2250));
    fakeApi.orders.get.mockResolvedValue(DETAIL);
    offerBoth();
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    await user.click(within(card).getByRole('button', { name: 'Recommander' }));
    const question = await screen.findByRole('dialog', {
      name: 'Remplacer votre panier par cette commande ?',
    });
    await user.click(within(question).getByRole('button', { name: 'Annuler' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.updateItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.removeItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('region', { name: CARD })).toBeInTheDocument();
  });

  it('SPEC-043-03-SC05 (SPEC-043-02 « UI et accessibilité ») — après « Annuler », le focus est de nouveau sur « Recommander »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    fakeApi.cart.getCart.mockResolvedValue(accountCart(1, 2250));
    let orderRead: (detail: typeof DETAIL) => void = () => {};
    fakeApi.orders.get.mockReturnValue(
      new Promise<typeof DETAIL>((resolve) => {
        orderRead = resolve;
      }),
    );
    offerBoth();
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    const button = within(card).getByRole('button', { name: 'Recommander' });
    await user.click(button);
    // While the dishes are checked the button stays focusable: a browser moves the focus of a
    // disabled button to the page (jsdom does not, hence this check as well as the one below).
    await waitFor(() => expect(fakeApi.orders.get).toHaveBeenCalled());
    expect(button).toBeEnabled();
    expect(button).toHaveFocus();
    await act(async () => {
      orderRead(DETAIL);
      await Promise.resolve();
    });
    const question = await screen.findByRole('dialog', {
      name: 'Remplacer votre panier par cette commande ?',
    });
    await user.click(within(question).getByRole('button', { name: 'Annuler' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() =>
      expect(within(card).getByRole('button', { name: 'Recommander' })).toHaveFocus(),
    );
  });

  it('SPEC-043-03 point 5 (SPEC-043-02-SC05) — plus rien n’est proposé : aucune question, panier intact, le message dans la carte', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    fakeApi.cart.getCart.mockResolvedValue(accountCart(1, 2250));
    fakeApi.orders.get.mockResolvedValue(DETAIL);
    offerProducts([]);
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    await user.click(within(card).getByRole('button', { name: 'Recommander' }));
    expect(await within(card).findByText(NOTHING_LEFT)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
    // The keyboard stays where it was: the button is never disabled while the dishes are checked.
    expect(within(card).getByRole('button', { name: 'Recommander' })).toHaveFocus();
  });

  it('SPEC-043-03 point 5 (SPEC-043-02 R5) — le réseau tombe : « Impossible de recommander pour le moment », rien n’est nommé', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    fakeApi.orders.get.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    render(<LastOrderCard />);

    const card = await screen.findByRole('region', { name: CARD });
    await user.click(within(card).getByRole('button', { name: 'Recommander' }));
    expect(
      await within(card).findByText('Impossible de recommander pour le moment'),
    ).toBeInTheDocument();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(takeHandoverNotice()).toBeNull();
  });

  it('SPEC-043-03-SC06 — la carte suit la connexion : elle part à la déconnexion, revient à la connexion, sans recharger', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(onePage([delivered()]));
    render(<LastOrderCard />);
    await screen.findByRole('region', { name: CARD });

    act(() => {
      resetBrowser(); // signs out: `djafat:auth-changed`
      window.dispatchEvent(new Event('djafat:auth-changed'));
    });
    await waitFor(() => expect(screen.queryByRole('region', { name: CARD })).toBeNull());

    act(() => signIn());
    expect(await screen.findByRole('region', { name: CARD })).toBeInTheDocument();
  });
});
