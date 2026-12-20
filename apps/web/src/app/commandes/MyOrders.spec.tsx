// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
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
import { MyOrders } from './MyOrders';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/commandes',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

function summary(
  id: string,
  code: string,
  status: string,
  minor: string,
  restaurantId = 'r-fatime',
) {
  return {
    id,
    code,
    status,
    total: { minor, currency: 'XAF' },
    restaurantId,
    items: [
      { name: 'Poulet braisé', quantity: 1, options: ['Demi'] },
      { name: 'Frites', quantity: 1, options: [] },
    ],
    createdAt: '2026-12-04T11:00:00Z',
    placedAt: '2026-12-04T11:00:00Z',
    deliveredAt: null,
  };
}

/** The order's detail as « Recommander » reads it: the dishes' and options' ids. */
function detail(withFrites: boolean) {
  return {
    id: 'o-livree',
    items: [
      {
        productId: 'p-poulet',
        name: 'Poulet braisé',
        quantity: 1,
        options: [{ optionId: 'o-demi' }],
      },
      { productId: withFrites ? 'p-frites' : null, name: 'Frites', quantity: 1, options: [] },
    ],
  };
}

/**
 * FEAT-043 (SPEC-043-02 point 1, Q23): « Recommander » now reads each dish in the catalogue before
 * touching the cart — the order's dishes are still offered, with the option « Demi ».
 */
function offerTheDishes() {
  offerProducts([
    productDetail('p-poulet', { options: [{ id: 'o-demi' }] }),
    productDetail('p-frites'),
  ]);
}

function ordersPage(items: ReturnType<typeof summary>[]) {
  return { items, page: 1, limit: 20, total: items.length };
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.router.push.mockReset();
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-027-05 — « Mes commandes »', () => {
  it('SPEC-027-05-SC01 — « En cours » : la commande acceptée, « Acceptée » et « Suivre » ; « Passées » : les trois autres, total, état et « Recommander »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([
        summary('o-acceptee', 'DJF-2001', 'confirmed', '4500'),
        summary('o-livree', 'DJF-2002', 'delivered', '5200'),
        summary('o-annulee-1', 'DJF-2003', 'cancelled', '3000'),
        summary('o-annulee-2', 'DJF-2004', 'cancelled', '2500'),
      ]),
    );
    render(<MyOrders />);

    const current = await screen.findByRole('region', { name: 'En cours' });
    const past = screen.getByRole('region', { name: 'Passées' });
    expect(fakeApi.orders.listMine).toHaveBeenCalledWith({ page: 1, limit: 20 });

    const live = within(current).getAllByRole('article');
    expect(live).toHaveLength(1);
    expect(live[0]).toHaveAccessibleName('Chez Fatimé, commande DJF-2001');
    expect(live[0]).toHaveTextContent('Acceptée');
    expect(live[0]).toHaveTextContent('1× Poulet braisé, 1× Frites');
    expect(within(live[0]!).getByRole('link', { name: 'Suivre' })).toHaveAttribute(
      'href',
      '/commandes/o-acceptee',
    );

    const done = within(past).getAllByRole('article');
    expect(done.map((article) => article.getAttribute('aria-label'))).toEqual([
      'Chez Fatimé, commande DJF-2002',
      'Chez Fatimé, commande DJF-2003',
      'Chez Fatimé, commande DJF-2004',
    ]);
    expect(done[0]).toHaveTextContent('Livrée');
    expect(done[1]).toHaveTextContent('Annulée');
    expect(done[0]!.textContent?.replace(/\s/g, ' ')).toContain('5 200 FCFA');
    for (const article of done) {
      expect(within(article).getByRole('button', { name: 'Recommander' })).toBeInTheDocument();
    }
  });

  it('SPEC-027-05-SC02 — « Recommander » avec un panier vide : les deux plats et leurs options vont au panier, et /panier s’ouvre', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    fakeApi.orders.get.mockResolvedValue(detail(true));
    offerTheDishes();
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/panier'));
    expect(fakeApi.cart.addItem).toHaveBeenCalledTimes(2);
    expect(fakeApi.cart.addItem).toHaveBeenNthCalledWith(1, {
      productId: 'p-poulet',
      quantity: 1,
      selectedOptionIds: ['o-demi'],
      replaceCart: true,
    });
    expect(fakeApi.cart.addItem).toHaveBeenNthCalledWith(2, {
      productId: 'p-frites',
      quantity: 1,
      selectedOptionIds: [],
    });
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('SPEC-027-05-SC03 — un plat retiré du menu : les autres vont au panier, et /panier dira « Plus proposés : Frites »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    fakeApi.orders.get.mockResolvedValue(detail(false));
    offerTheDishes();
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/panier'));
    expect(fakeApi.cart.addItem).toHaveBeenCalledTimes(1);
    expect(takeHandoverNotice()).toEqual({ replaced: false, missing: ['Frites'] });
  });

  it('SPEC-027-05-SC04 — un panier avec un plat : on demande s’il faut le remplacer ; non ne change rien, oui le remplace', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    fakeApi.cart.getCart.mockResolvedValue(accountCart(1, 2250));
    fakeApi.orders.get.mockResolvedValue(detail(true));
    offerTheDishes();
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    const question = await screen.findByRole('dialog', {
      name: 'Remplacer votre panier par cette commande ?',
    });
    await user.click(within(question).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    // SPEC-043-02 point 1 (FEAT-043, Q23) changes this expectation: the order and its dishes are
    // now read BEFORE the question (FEAT-027 read the order only after « Remplacer »). Reads only:
    // « non ne change rien » still holds — nothing below changed the cart.
    expect(fakeApi.orders.get).toHaveBeenCalledTimes(1);
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Recommander' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remplacer' }),
    );
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/panier'));
    expect(fakeApi.cart.clear).toHaveBeenCalledTimes(1);
    expect(fakeApi.cart.addItem).toHaveBeenCalledTimes(2);
  });

  it('SPEC-027-05 « Erreurs » — « Recommander » en échec réseau : « Impossible de recommander pour le moment »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    fakeApi.orders.get.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    expect(await screen.findByText('Impossible de recommander pour le moment')).toBeInTheDocument();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it('SPEC-027-05-SC05 — un visiteur lit « Connectez-vous pour voir vos commandes » et « Se connecter » mène à /compte?redirect=/commandes', async () => {
    render(<MyOrders />);
    expect(await screen.findByText('Connectez-vous pour voir vos commandes')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Se connecter' });
    const target = new URL(link.getAttribute('href') ?? '', 'https://djafat.test');
    expect(target.pathname).toBe('/compte');
    expect(target.searchParams.get('redirect')).toBe('/commandes');
    expect(fakeApi.orders.listMine).not.toHaveBeenCalled();
  });

  it('SPEC-027-05 R6 et « Erreurs » — aucune commande : « Vous n’avez pas encore commandé » ; liste illisible : « Réessayer »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockRejectedValueOnce(new Error('offline'));
    render(<MyOrders />);

    expect(await screen.findByText('Impossible de charger vos commandes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Vous n’avez pas encore commandé')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voir les restaurants' })).toHaveAttribute(
      'href',
      '/restaurants',
    );
  });

  it('SPEC-027-05 R1 — « Voir plus » lit les 20 suivantes', async () => {
    const user = userEvent.setup();
    signIn();
    const first = Array.from({ length: 20 }, (_, i) =>
      summary(`o-${i}`, `DJF-${3000 + i}`, 'delivered', '1000'),
    );
    fakeApi.orders.listMine
      .mockResolvedValueOnce({ items: first, page: 1, limit: 20, total: 21 })
      .mockResolvedValueOnce({
        items: [summary('o-20', 'DJF-3020', 'delivered', '1000')],
        page: 2,
        limit: 20,
        total: 21,
      });
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Voir plus' }));
    expect(fakeApi.orders.listMine).toHaveBeenLastCalledWith({ page: 2, limit: 20 });
    expect(
      await screen.findByRole('article', { name: 'Chez Fatimé, commande DJF-3020' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Voir plus' })).toBeNull();
  });
});

const NOTHING_LEFT = 'Les plats de cette commande ne sont plus proposés.';

describe('SPEC-043-02 — « Recommander » dans « Mes commandes »', () => {
  it('SPEC-043-02-SC02 — un panier d’un autre restaurant : la question, puis « Remplacer » vide le panier, ajoute les plats et ouvre /panier', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    const other = accountCart(2, 1500);
    fakeApi.cart.getCart.mockResolvedValue({ cart: { ...other.cart, restaurantId: 'r-sahel' } });
    fakeApi.orders.get.mockResolvedValue(detail(true));
    offerTheDishes();
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    const question = await screen.findByRole('dialog', {
      name: 'Remplacer votre panier par cette commande ?',
    });
    expect(question).toHaveTextContent('Les plats de votre panier actuel seront retirés.');
    await user.click(within(question).getByRole('button', { name: 'Remplacer' }));

    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/panier'));
    expect(fakeApi.cart.clear).toHaveBeenCalledTimes(1);
    expect(fakeApi.cart.clear.mock.invocationCallOrder[0]).toBeLessThan(
      fakeApi.cart.addItem.mock.invocationCallOrder[0]!,
    );
    expect(fakeApi.cart.addItem).toHaveBeenNthCalledWith(1, {
      productId: 'p-poulet',
      quantity: 1,
      selectedOptionIds: ['o-demi'],
      replaceCart: true,
    });
    expect(fakeApi.cart.addItem).toHaveBeenNthCalledWith(2, {
      productId: 'p-frites',
      quantity: 1,
      selectedOptionIds: [],
    });
  });

  it('SPEC-043-02-SC03 — « Annuler » : la question se ferme, aucune demande ne change le panier, la page reste « Mes commandes »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    fakeApi.cart.getCart.mockResolvedValue(accountCart(1, 2250));
    fakeApi.orders.get.mockResolvedValue(detail(true));
    offerTheDishes();
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    const question = await screen.findByRole('dialog', {
      name: 'Remplacer votre panier par cette commande ?',
    });
    const buttons = within(question)
      .getAllByRole('button')
      .map((b) => b.textContent)
      .filter((text) => text === 'Annuler' || text === 'Remplacer');
    expect(buttons).toEqual(['Annuler', 'Remplacer']);
    await user.click(within(question).getByRole('button', { name: 'Annuler' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.updateItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.removeItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { level: 1, name: 'Mes commandes' })).toBeInTheDocument();
  });

  it('SPEC-043-02-SC05 — plus rien n’est proposé : aucune question, le panier intact, « Les plats de cette commande ne sont plus proposés. »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([summary('o-livree', 'DJF-2002', 'delivered', '5200')]),
    );
    fakeApi.cart.getCart.mockResolvedValue(accountCart(1, 2250));
    fakeApi.orders.get.mockResolvedValue(detail(true));
    offerProducts([]);
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    const message = await screen.findByText(NOTHING_LEFT);
    expect(message.closest('[role="status"], [role="alert"]')).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fakeApi.cart.clear).not.toHaveBeenCalled();
    expect(fakeApi.cart.addItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.updateItem).not.toHaveBeenCalled();
    expect(fakeApi.cart.removeItem).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { level: 1, name: 'Mes commandes' })).toBeInTheDocument();

    // « UI et accessibilité »: the message goes at the next « Recommander ».
    offerTheDishes();
    await user.click(screen.getByRole('button', { name: 'Recommander' }));
    await screen.findByRole('dialog', { name: 'Remplacer votre panier par cette commande ?' });
    expect(screen.queryByText(NOTHING_LEFT)).toBeNull();
  });

  it('SPEC-043-02-SC08 — livrée, annulée, refusée, expirée, de restaurants ouverts : chacune a « Recommander »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([
        summary('o-livree', 'DJF-2101', 'delivered', '5200'),
        summary('o-annulee', 'DJF-2102', 'cancelled', '3000', 'r-sahel'),
        summary('o-refusee', 'DJF-2103', 'rejected', '2500'),
        summary('o-expiree', 'DJF-2104', 'expired', '2000', 'r-sahel'),
      ]),
    );
    render(<MyOrders />);

    // Once the public list is read (the names show), every card still has its button.
    await screen.findAllByRole('article', { name: /^Sahel Grill, commande/ });
    const past = screen.getByRole('region', { name: 'Passées' });
    const cards = within(past).getAllByRole('article');
    expect(cards).toHaveLength(4);
    for (const card of cards) {
      expect(within(card).getByRole('button', { name: 'Recommander' })).toBeInTheDocument();
    }
  });

  it('SPEC-043-02-SC09 — restaurant fermé en ce moment : « Fermé pour le moment » à la place du bouton', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([
        summary('o-pizza', 'DJF-2201', 'delivered', '4000', 'r-pizza'),
        summary('o-fatime', 'DJF-2202', 'delivered', '5200'),
      ]),
    );
    render(<MyOrders />);

    const closed = await screen.findByRole('article', { name: 'Pizza N’Djam, commande DJF-2201' });
    await waitFor(() => expect(closed).toHaveTextContent('Fermé pour le moment'));
    expect(within(closed).queryByRole('button', { name: 'Recommander' })).toBeNull();
    expect(within(closed).queryByRole('button', { name: /Fermé pour le moment/ })).toBeNull();
    const open = screen.getByRole('article', { name: 'Chez Fatimé, commande DJF-2202' });
    expect(within(open).getByRole('button', { name: 'Recommander' })).toBeInTheDocument();
    expect(open).not.toHaveTextContent('Fermé pour le moment');
  });

  it('SPEC-043-02-SC10 — restaurant qui n’est plus sur le site : la carte reste (« Restaurant »), sans bouton ni « Fermé pour le moment »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      ordersPage([
        summary('o-parti', 'DJF-2301', 'delivered', '4000', 'r-parti'),
        summary('o-fatime', 'DJF-2302', 'delivered', '5200'),
      ]),
    );
    render(<MyOrders />);

    // The public list is read once the other card carries its restaurant's name.
    await screen.findByRole('article', { name: 'Chez Fatimé, commande DJF-2302' });
    const gone = screen.getByRole('article', { name: 'Restaurant, commande DJF-2301' });
    await waitFor(() =>
      expect(within(gone).queryByRole('button', { name: 'Recommander' })).toBeNull(),
    );
    expect(gone).not.toHaveTextContent('Fermé pour le moment');
  });
});
