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
const BAND = 'Travailler avec DJAFAT';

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

describe('SPEC-043-01 — les points de confiance et la bande de l’accueil', () => {
  it('SPEC-043-01-SC01 — trois points, dans l’ordre, chacun avec une icône décorative, après la recherche et avant « Catégories »', async () => {
    render(await HomePage());

    const list = pointsList();
    const items = within(list).getAllByRole('listitem');
    expect(items.map((item) => item.textContent?.trim())).toEqual(POINTS);
    for (const item of items) {
      const icon = item.querySelector('svg');
      expect(icon).not.toBeNull();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
    const search = screen.getByRole('searchbox');
    const categories = screen.getByRole('heading', { level: 2, name: 'Catégories' });
    expect(before(search, list)).toBe(true);
    expect(before(list, categories)).toBe(true);
  });

  it('SPEC-043-01-SC03 — la région « Travailler avec DJAFAT » mène aux deux inscriptions', async () => {
    render(await HomePage());

    const band = screen.getByRole('region', { name: BAND });
    expect(within(band).getByRole('heading', { level: 2, name: BAND })).toBeInTheDocument();
    expect(within(band).getByRole('link', { name: 'Devenir livreur' })).toHaveAttribute(
      'href',
      '/compte?inscription=livreur',
    );
    expect(within(band).getByRole('link', { name: 'Inscrire mon restaurant' })).toHaveAttribute(
      'href',
      '/compte?inscription=restaurant',
    );
  });

  it('SPEC-043-01-SC04 — la bande est le dernier bloc, après « Voir tous les restaurants »', async () => {
    render(await HomePage());

    const main = screen.getByRole('main');
    const band = screen.getByRole('region', { name: BAND });
    expect(main.lastElementChild).toBe(band);
    expect(before(screen.getByRole('link', { name: 'Voir tous les restaurants' }), band)).toBe(
      true,
    );
  });

  it('SPEC-043-01-SC04 — la liste des restaurants ne se charge pas : les trois points et la bande sont là', async () => {
    fakeApi.catalog.listRestaurants.mockRejectedValue(new Error('offline'));
    render(await HomePage());

    expect(screen.getByText('Impossible de charger les restaurants')).toBeInTheDocument();
    expect(within(pointsList()).getAllByRole('listitem')).toHaveLength(3);
    const band = screen.getByRole('region', { name: BAND });
    expect(screen.getByRole('main').lastElementChild).toBe(band);
  });

  it('SPEC-043-01 point 4 — un client connecté voit aussi les trois points et la bande', async () => {
    signIn();
    render(await HomePage());

    expect(within(pointsList()).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('region', { name: BAND })).toBeInTheDocument();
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
});
