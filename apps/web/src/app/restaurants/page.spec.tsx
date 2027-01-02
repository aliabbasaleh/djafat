// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES, fakeApi, resetFakeApi } from '@/test/fake-api';
import RestaurantsPage from './page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/restaurants',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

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

function page(items: ReturnType<typeof restaurant>[], total = items.length, totalPages = 1) {
  return { items, page: 1, limit: 20, total, totalPages };
}

/** The list for this address (`/restaurants?…`), as the server renders it. */
async function renderList(query: Record<string, string> = {}) {
  render(await RestaurantsPage({ searchParams: Promise.resolve(query) }));
}

beforeEach(() => {
  resetFakeApi();
  fakeApi.catalog.listRestaurants.mockResolvedValue(
    page([restaurant('r-fatime', 'Chez Fatimé'), restaurant('r-sahel', 'Sahel Grill')]),
  );
});

/** The row's links and buttons, in the page's order, by their text. */
function controls(row: HTMLElement): Array<string | null> {
  return [...row.querySelectorAll('a, button')].map((el) => el.textContent);
}

describe('SPEC-043-04 — la liste des restaurants et ses filtres', () => {
  it('SPEC-043-04-SC01 — plus de case ni de liste de tri : la rangée « Ouvert maintenant », « Trier : Recommandés », puis les catégories', async () => {
    await renderList();

    expect(screen.queryByRole('checkbox', { name: 'Ouvert maintenant' })).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Trier par' })).toBeNull();
    expect(fakeApi.catalog.listCategories).toHaveBeenCalled();
    const row = screen.getByRole('navigation', { name: 'Filtres' });
    expect(controls(row)).toEqual([
      'Ouvert maintenant',
      'Trier : Recommandés',
      ...CATEGORIES.map((c) => c.name),
    ]);
    // Point 2 (v4): under the title; the search is the bar's.
    const title = screen.getByRole('heading', { level: 1, name: 'Restaurants' });
    expect(title.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
  });

  it('SPEC-043-04-SC12 (v2, « UI et accessibilité ») — les titres se suivent sans saut : « Restaurants », puis chaque nom en niveau 2', async () => {
    await renderList();

    const levels = screen
      .getAllByRole('heading')
      .map((h) => [Number(h.tagName.slice(1)), h.textContent]);
    expect(levels).toEqual([
      [1, 'Restaurants'],
      [2, 'Chez Fatimé'],
      [2, 'Sahel Grill'],
    ]);
  });

  it.each([
    ['sans filtre', { page: '99' }],
    ['avec des filtres', { page: '99', openNow: 'true', sort: 'rating' }],
  ])(
    'SPEC-043-04 « Erreurs » — une page au-delà de la dernière (%s) : « Aucun résultat », comme aujourd’hui',
    async (_case, query) => {
      fakeApi.catalog.listRestaurants.mockResolvedValue({
        items: [],
        page: 99,
        limit: 20,
        total: 2,
        totalPages: 1,
      });
      await renderList(query);

      expect(screen.getByText('Aucun résultat')).toBeInTheDocument();
      expect(screen.queryByText('Aucun restaurant pour l’instant')).toBeNull();
      expect(screen.queryByText('Aucun restaurant ne correspond')).toBeNull();
    },
  );

  it('SPEC-043-04-SC02 — sur /restaurants?sort=rating, « Ouvert maintenant » mène à openNow=true&sort=rating', async () => {
    await renderList({ sort: 'rating' });
    expect(screen.getByRole('link', { name: 'Ouvert maintenant' })).toHaveAttribute(
      'href',
      '/restaurants?openNow=true&sort=rating',
    );
    expect(fakeApi.catalog.listRestaurants).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'rating', page: 1 }),
    );
  });

  it('SPEC-043-04-SC05 — sur /restaurants?openNow=true&search=Pizzas : « Pizzas » choisie', async () => {
    fakeApi.catalog.listRestaurants.mockResolvedValue(
      page([restaurant('r-pizza', 'Pizza N’Djam')]),
    );
    await renderList({ openNow: 'true', search: 'Pizzas' });

    expect(screen.getByRole('link', { name: 'Pizzas' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'Ouvert maintenant' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('SPEC-027-02-SC07 — la liste n’a pas de champ de recherche : celui de la barre est le seul', async () => {
    await renderList({ search: 'poulet' });
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('search')).toBeNull();
  });

  it('SPEC-043-04-SC13 — « Résultats pour « poulet » », et « Effacer la recherche » garde « Ouvert maintenant » et le tri', async () => {
    await renderList({ search: 'poulet', openNow: 'true', sort: 'rating' });
    expect(screen.getByText('Résultats pour « poulet »')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Effacer la recherche' })).toHaveAttribute(
      'href',
      '/restaurants?openNow=true&sort=rating',
    );
  });

  it.each([
    ['sans recherche', {}],
    ['une catégorie (sa puce est choisie)', { search: 'Pizzas' }],
  ])('SPEC-043-04-SC13 — %s : ni « Résultats pour », ni « Effacer »', async (_case, query) => {
    await renderList(query);
    expect(screen.queryByText(/^Résultats pour/)).toBeNull();
    expect(screen.queryByRole('link', { name: 'Effacer la recherche' })).toBeNull();
  });

  it('SPEC-043-04-SC08 — la page suivante garde openNow=true et sort=rating', async () => {
    fakeApi.catalog.listRestaurants.mockResolvedValue(
      page(
        Array.from({ length: 20 }, (_, i) => restaurant(`r-${i}`, `Restaurant ${i}`)),
        45,
        3,
      ),
    );
    await renderList({ openNow: 'true', sort: 'rating' });

    const pagination = screen.getByRole('navigation', { name: 'Pagination' });
    const next = within(pagination).getByRole('link', { name: /Suivant/ });
    const target = new URL(next.getAttribute('href') ?? '', 'https://djafat.test');
    expect(target.searchParams.get('openNow')).toBe('true');
    expect(target.searchParams.get('sort')).toBe('rating');
    expect(target.searchParams.get('page')).toBe('2');
  });

  it('SPEC-043-04-SC09 — rien ne correspond : « Aucun restaurant ne correspond » et « Retirer les filtres » vers /restaurants', async () => {
    fakeApi.catalog.listRestaurants.mockResolvedValue(page([]));
    await renderList({ search: 'zzz', openNow: 'true' });

    expect(screen.getByText('Aucun restaurant ne correspond')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retirer les filtres' })).toHaveAttribute(
      'href',
      '/restaurants',
    );
    expect(screen.queryByText('Aucun résultat')).toBeNull();
  });

  it('SPEC-043-04 point 8 — liste vide sans filtre : « Aucun restaurant pour l’instant », sans « Retirer les filtres »', async () => {
    fakeApi.catalog.listRestaurants.mockResolvedValue(page([]));
    await renderList();

    expect(screen.getByText('Aucun restaurant pour l’instant')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Retirer les filtres' })).toBeNull();
  });

  it('SPEC-043-04-SC10 — arrivée de l’accueil sur /restaurants?search=Burgers : la puce « Burgers » est choisie', async () => {
    fakeApi.catalog.listCategories.mockResolvedValue([
      { name: 'Burgers', restaurantCount: 2 },
      { name: 'Pizzas', restaurantCount: 1 },
    ]);
    await renderList({ search: 'Burgers' });

    expect(screen.getByRole('link', { name: 'Burgers' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: 'Pizzas' })).not.toHaveAttribute('aria-current');
  });

  it('SPEC-052-01-SC05 — ?kind=pizzas : la liste est demandée pour cette catégorie, sa puce est choisie, avec son icône', async () => {
    fakeApi.catalog.listCategories.mockResolvedValue([
      { name: 'Burgers', kind: 'burgers', icon: 'hamburger', restaurantCount: 2 },
      { name: 'Pizzas', kind: 'pizzas', icon: 'pizza', restaurantCount: 1 },
    ]);
    await renderList({ kind: 'pizzas', openNow: 'true' });

    expect(fakeApi.catalog.listRestaurants).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'pizzas', openNow: true }),
    );
    const pizzas = screen.getByRole('link', { name: 'Pizzas' });
    expect(pizzas).toHaveAttribute('aria-current', 'true');
    expect(pizzas).toHaveAttribute('href', '/restaurants?openNow=true');
    expect(pizzas.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByText(/Résultats pour/)).toBeNull();
  });

  it('SPEC-052-01-SC05 — une clé illisible dans l’adresse : toute la liste, jamais une page d’erreur', async () => {
    await renderList({ kind: 'Pas une clé' });
    expect(fakeApi.catalog.listRestaurants).toHaveBeenCalled();
    for (const [query] of fakeApi.catalog.listRestaurants.mock.calls as Array<[object]>) {
      expect(query).not.toHaveProperty('kind');
    }
  });

  it('SPEC-043-04 « Erreurs » — GET /categories échoue : la rangée n’a que « Ouvert maintenant » et « Trier », aucun message', async () => {
    fakeApi.catalog.listCategories.mockRejectedValue(new Error('offline'));
    await renderList();

    const row = screen.getByRole('navigation', { name: 'Filtres' });
    expect(controls(row)).toEqual(['Ouvert maintenant', 'Trier : Recommandés']);
    expect(screen.queryByRole('alert')).toBeNull();
    // The list still shows (a card names its restaurant more than once).
    expect(screen.getAllByText('Chez Fatimé').length).toBeGreaterThan(0);
  });

  it('SPEC-043-04 « Erreurs » — la liste ne se charge pas : « Impossible de charger les restaurants », la rangée reste', async () => {
    fakeApi.catalog.listRestaurants.mockRejectedValue(new Error('offline'));
    await renderList({ openNow: 'true' });

    expect(screen.getByText('Impossible de charger les restaurants')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Filtres' })).toBeInTheDocument();
  });

  it('SPEC-043-04 R1 — une valeur de tri inconnue vaut « Recommandés »', async () => {
    await renderList({ sort: 'cheapest' });
    expect(screen.getByRole('button', { name: 'Trier : Recommandés' })).toBeInTheDocument();
    expect(fakeApi.catalog.listRestaurants).toHaveBeenCalledWith(
      expect.not.objectContaining({ sort: 'cheapest' }),
    );
  });
});
