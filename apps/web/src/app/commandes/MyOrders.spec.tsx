// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { takeHandoverNotice } from '@/lib/cart-handover';
import { accountCart, fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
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

function summary(id: string, code: string, status: string, minor: string) {
  return {
    id,
    code,
    status,
    total: { minor, currency: 'XAF' },
    restaurantId: 'r-fatime',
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
    render(<MyOrders />);

    await user.click(await screen.findByRole('button', { name: 'Recommander' }));
    const question = await screen.findByRole('dialog', {
      name: 'Remplacer votre panier par cette commande ?',
    });
    await user.click(within(question).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(fakeApi.orders.get).not.toHaveBeenCalled();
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
