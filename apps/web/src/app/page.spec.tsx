// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import HomePage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const POINTS = [
  'Payez à la livraison ou par mobile money',
  'Des livreurs de votre quartier',
  'Suivez votre commande en direct',
];
/** FEAT-045 (SPEC-045-01 R1): what the site no longer shows — the other portals' sign-ups. */
const OTHER_PORTALS = /Travailler avec DJAFAT|Devenir livreur|Inscrire mon restaurant/;

/** Nothing on the page invites to become a courier or to register a restaurant. */
function expectNoOtherPortal(): void {
  expect(screen.queryByRole('region', { name: 'Travailler avec DJAFAT' })).toBeNull();
  expect(screen.queryByText(OTHER_PORTALS)).toBeNull();
  for (const link of screen.queryAllByRole('link')) {
    expect(link.getAttribute('href') ?? '').not.toMatch(/inscription=(livreur|restaurant)/);
  }
}

function restaurant(id: string, name: string, availability = 'OPEN') {
  return {
    id,
    slug: id,
    name,
    description: null,
    logoUrl: null,
    coverUrl: null,
    ratingAvg: 4.5,
    ratingCount: 12,
    prepTimeMin: 25,
    minOrder: { minor: '2000', currency: 'XAF' },
    availability,
  };
}

function restaurantsPage(items: ReturnType<typeof restaurant>[]) {
  return { items, page: 1, limit: 12, total: items.length, totalPages: 1 };
}

/** `a` comes before `b` in the page. */
function before(a: Node, b: Node): boolean {
  return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/** The trust points: the list that holds their sentences. */
function pointsList(): HTMLElement {
  const list = screen.getByText(POINTS[0]!).closest('ul');
  if (!list) throw new Error('the trust points are not a list');
  return list;
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  fakeApi.catalog.listRestaurants.mockResolvedValue(
    restaurantsPage([restaurant('r-fatime', 'Chez Fatimé')]),
  );
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-043-01 — les points de confiance de l’accueil', () => {
  it('SPEC-043-01-SC01 — trois points, dans l’ordre, chacun avec une icône décorative, après le titre et avant « Catégories »', async () => {
    render(await HomePage());

    const list = pointsList();
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => item.textContent?.trim())).toEqual(POINTS);
    for (const item of items) {
      const icon = item.querySelector('svg');
      expect(icon).not.toBeNull();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
    const title = screen.getByRole('heading', { level: 1 });
    const categories = screen.getByRole('heading', { level: 2, name: 'Catégories' });
    expect(before(title, list)).toBe(true);
    expect(before(list, categories)).toBe(true);
  });

  it('SPEC-027-02-SC07 — l’accueil n’a pas de champ de recherche : celui de la barre est le seul', async () => {
    render(await HomePage());
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('search')).toBeNull();
  });

  // FEAT-045 (SPEC-043-01 v4, SPEC-045-01 R1): the band « Travailler avec DJAFAT » went.
  it('SPEC-043-01-SC03 (v4), SPEC-045-01-SC01 — l’accueil finit sur « Voir tous les restaurants » ; ni la bande, ni ses liens, rien n’invite à devenir livreur ni à inscrire un restaurant', async () => {
    render(await HomePage());

    const main = screen.getByRole('main');
    const seeMore = screen.getByRole('link', { name: 'Voir tous les restaurants' });
    expect(main.lastElementChild?.contains(seeMore)).toBe(true);
    expectNoOtherPortal();
  });

  it('SPEC-043-01-SC04, SPEC-045-01-SC01 — la liste des restaurants ne se charge pas : les trois points sont là, rien des autres portails', async () => {
    fakeApi.catalog.listRestaurants.mockRejectedValue(new Error('offline'));
    render(await HomePage());

    expect(screen.getByText('Impossible de charger les restaurants')).toBeInTheDocument();
    expect(within(pointsList()).getAllByRole('listitem')).toHaveLength(3);
    expectNoOtherPortal();
  });

  it('SPEC-043-01 point 4, SPEC-045-01-SC01 — un client connecté voit aussi les trois points, rien des autres portails', async () => {
    signIn();
    render(await HomePage());

    expect(within(pointsList()).getAllByRole('listitem')).toHaveLength(3);
    expectNoOtherPortal();
  });
});

describe('SPEC-043-03 — la carte sur l’accueil', () => {
  it('SPEC-043-03-SC01 — « Votre dernière commande » vient après les points de confiance et avant « Catégories »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue({
      items: [
        {
          id: 'o-derniere',
          code: 'DJF-4001',
          status: 'delivered',
          total: { minor: '3500', currency: 'XAF' },
          restaurantId: 'r-fatime',
          items: [
            { name: 'Frites', quantity: 2, options: [] },
            { name: 'Jus de bissap', quantity: 1, options: [] },
          ],
          createdAt: '2026-12-18T11:00:00Z',
          placedAt: '2026-12-18T11:00:00Z',
          deliveredAt: '2026-12-18T11:40:00Z',
        },
      ],
      page: 1,
      limit: 1,
      total: 1,
    });
    render(await HomePage());

    const card = await screen.findByRole('region', { name: 'Votre dernière commande' });
    expect(before(pointsList(), card)).toBe(true);
    expect(before(card, screen.getByRole('heading', { level: 2, name: 'Catégories' }))).toBe(true);
  });
});

describe('SPEC-043-04 — de l’accueil à la liste', () => {
  it('SPEC-043-04-SC10 — la catégorie « Burgers » de l’accueil mène à /restaurants?search=Burgers', async () => {
    fakeApi.catalog.listCategories.mockResolvedValue([
      { name: 'Burgers', restaurantCount: 2 },
      { name: 'Pizzas', restaurantCount: 1 },
    ]);
    render(await HomePage());

    const categories = screen.getByRole('navigation', { name: 'Catégories' });
    expect(within(categories).getByRole('link', { name: 'Burgers' })).toHaveAttribute(
      'href',
      '/restaurants?search=Burgers',
    );
  });

  it('SPEC-052-01-SC05 — une catégorie de la liste de DJAFAT montre son icône et mène à son filtre', async () => {
    fakeApi.catalog.listCategories.mockResolvedValue([
      { name: 'Pizzas', kind: 'pizzas', icon: 'pizza', restaurantCount: 1 },
    ]);
    render(await HomePage());

    const pizzas = within(screen.getByRole('navigation', { name: 'Catégories' })).getByRole(
      'link',
      { name: 'Pizzas' },
    );
    expect(pizzas).toHaveAttribute('href', '/restaurants?kind=pizzas');
    expect(pizzas.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
