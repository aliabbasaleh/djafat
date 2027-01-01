// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, resetBrowser, resetFakeApi } from '@/test/fake-api';
import { SiteSearch } from './SiteSearch';

const nav = vi.hoisted(() => ({
  pathname: '/',
  search: '',
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const FIELD = 'Rechercher un restaurant ou un plat';

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.router.push.mockReset();
  nav.pathname = '/';
  nav.search = '';
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-027-02 — la recherche de la barre', () => {
  it('SPEC-027-02-SC03 — une suggestion ouvre sa page : Chez Fatimé ouvre /restaurants/chez-fatime ; la catégorie Pizzas ouvrirait /restaurants?search=Pizzas', async () => {
    const user = userEvent.setup();
    render(<SiteSearch />);
    const field = screen.getByRole('searchbox', { name: FIELD });

    await user.type(field, 'fat');
    const fatime = await screen.findByRole('link', { name: /Chez Fatimé/ });
    expect(fatime).toHaveAttribute('href', '/restaurants/chez-fatime');
    expect(fatime).toHaveTextContent('Ouvert');
    expect(screen.getByText('1 suggestion')).toBeInTheDocument();

    await user.clear(field);
    await user.type(field, 'piz');
    const pizzas = await screen.findByRole('link', { name: /^Pizzas/ });
    expect(pizzas).toHaveAttribute('href', '/restaurants?search=Pizzas');
    expect(pizzas).toHaveTextContent('2 restaurants');
    expect(screen.getByRole('link', { name: /Pizza N’Djam/ })).toHaveTextContent(
      'Fermé pour le moment',
    );
  });

  it('SPEC-027-02 R3 — Entrée ouvre /restaurants?search=<texte> ; un texte vide ne cherche rien', async () => {
    const user = userEvent.setup();
    render(<SiteSearch />);
    const field = screen.getByRole('searchbox', { name: FIELD });

    await user.type(field, '   {Enter}');
    expect(nav.router.push).not.toHaveBeenCalled();

    await user.type(field, 'poulet braisé{Enter}');
    expect(nav.router.push).toHaveBeenCalledWith('/restaurants?search=poulet%20brais%C3%A9');
  });

  it('SPEC-027-02 R7 — rien trouvé : « Aucun restaurant ni catégorie pour « zzz » », et « Tous les résultats » reste', async () => {
    const user = userEvent.setup();
    render(<SiteSearch />);
    await user.type(screen.getByRole('searchbox', { name: FIELD }), 'zzz');

    expect(
      await screen.findByText('Aucun restaurant ni catégorie pour « zzz »'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tous les résultats pour « zzz »' })).toHaveAttribute(
      'href',
      '/restaurants?search=zzz',
    );
  });

  it('SPEC-027-02 R1 — téléphone : la loupe ouvre « Rechercher », le champ a le focus ; Échap la ferme et rend le focus à la loupe', async () => {
    const user = userEvent.setup();
    render(<SiteSearch />);
    const magnifier = screen.getByRole('button', { name: 'Rechercher' });

    await user.click(magnifier);
    const sheet = screen.getByRole('dialog', { name: 'Rechercher' });
    const field = within(sheet).getByRole('searchbox', { name: FIELD });
    expect(field).toHaveFocus();
    expect(within(sheet).getByRole('button', { name: 'Retour' })).toBeInTheDocument();

    await user.type(field, 'gri');
    expect(within(sheet).getByRole('button', { name: 'Effacer la recherche' })).toBeInTheDocument();
    expect(await within(sheet).findByRole('link', { name: /^Grillades/ })).toHaveAttribute(
      'href',
      '/restaurants?search=Grillades',
    );

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Rechercher' })).toBeNull();
    expect(magnifier).toHaveFocus();
  });

  it('SPEC-027-02 R1 (v3) — la loupe du champ lance la recherche', async () => {
    const user = userEvent.setup();
    render(<SiteSearch />);
    await user.type(screen.getByRole('searchbox', { name: FIELD }), 'grill');
    await user.click(screen.getByRole('button', { name: 'Lancer la recherche' }));
    expect(nav.router.push).toHaveBeenCalledWith('/restaurants?search=grill');
  });

  it('SPEC-027-02-SC08, SPEC-043-04-SC07 — sur des résultats, le champ montre la recherche ; une nouvelle garde « Ouvert maintenant » et le tri, avec ou sans JavaScript', async () => {
    const user = userEvent.setup();
    nav.pathname = '/restaurants';
    nav.search = 'search=poulet&openNow=true&sort=rating';
    render(<SiteSearch />);
    const field = screen.getByRole('searchbox', { name: FIELD });
    expect(field).toHaveValue('poulet');

    await user.clear(field);
    await user.type(field, 'grill');
    const form = screen.getByRole<HTMLFormElement>('search');
    expect(form.getAttribute('action')).toBe('/restaurants');
    expect(Object.fromEntries(new FormData(form))).toEqual({
      search: 'grill',
      openNow: 'true',
      sort: 'rating',
    });
    expect(
      await screen.findByRole('link', { name: 'Tous les résultats pour « grill »' }),
    ).toHaveAttribute('href', '/restaurants?openNow=true&sort=rating&search=grill');

    await user.type(field, '{Enter}');
    expect(nav.router.push).toHaveBeenCalledWith(
      '/restaurants?openNow=true&sort=rating&search=grill',
    );
  });

  it('SPEC-027-02 R6, SPEC-043-04-SC05 — l’adresse change (une puce, retour arrière, une autre page) : le champ la suit', () => {
    nav.pathname = '/restaurants';
    nav.search = 'search=poulet';
    const { rerender } = render(<SiteSearch />);
    const field = screen.getByRole('searchbox', { name: FIELD });
    nav.search = 'search=Pizzas';
    rerender(<SiteSearch />);
    expect(field).toHaveValue('Pizzas');
    nav.pathname = '/commandes';
    nav.search = '';
    rerender(<SiteSearch />);
    expect(field).toHaveValue('');
  });

  it('SPEC-027-02-SC09 — la croix efface le texte, Entrée retire la recherche et garde « Ouvert maintenant »', async () => {
    const user = userEvent.setup();
    nav.pathname = '/restaurants';
    nav.search = 'search=poulet&openNow=true';
    render(<SiteSearch />);
    const field = screen.getByRole('searchbox', { name: FIELD });

    await user.click(screen.getByRole('button', { name: 'Effacer la recherche' }));
    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(nav.router.push).toHaveBeenCalledWith('/restaurants?openNow=true');
  });

  it('SPEC-027-02-SC13 — « pou » : « Au menu » propose les restaurants qui en servent ; le serveur est demandé une fois, quand la frappe s’arrête', async () => {
    const user = userEvent.setup();
    render(<SiteSearch />);
    await user.type(screen.getByRole('searchbox', { name: FIELD }), 'pou');

    const menu = await screen.findByRole('region', { name: 'Au menu' });
    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/restaurants/chez-fatime', '/restaurants/sahel-grill']);
    expect(screen.getByText('2 suggestions')).toBeInTheDocument();
    expect(screen.queryByText(/^Aucun restaurant ni catégorie/)).toBeNull();
    const searches = fakeApi.catalog.listRestaurants.mock.calls.filter(
      ([params]) => (params as { search?: string }).search !== undefined,
    );
    expect(searches).toEqual([[{ search: 'pou', limit: 10 }]]);
  });

  it('SPEC-027-02 R9 — un restaurant déjà proposé par son nom n’est pas répété « Au menu » ; le serveur muet : les noms restent', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<SiteSearch />);
    await user.type(screen.getByRole('searchbox', { name: FIELD }), 'grill');
    await screen.findByRole('link', { name: /Sahel Grill/ });
    await waitFor(() =>
      expect(fakeApi.catalog.listRestaurants).toHaveBeenCalledWith({ search: 'grill', limit: 10 }),
    );
    expect(screen.queryByRole('region', { name: 'Au menu' })).toBeNull();
    unmount();

    fakeApi.catalog.listRestaurants.mockRejectedValue(new Error('offline'));
    render(<SiteSearch />);
    await user.type(screen.getByRole('searchbox', { name: FIELD }), 'zzz');
    expect(
      await screen.findByText('Aucun restaurant ni catégorie pour « zzz »'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('SPEC-027-02-SC14 — le champ ouvert avant les scripts du site : la fenêtre « Rechercher » prend la suite avec le texte tapé', async () => {
    const root = document.documentElement;
    root.setAttribute('data-early-search', 'pou');
    render(<SiteSearch />);

    const sheet = await screen.findByRole('dialog', { name: 'Rechercher' });
    const field = within(sheet).getByRole('searchbox', { name: FIELD });
    expect(field).toHaveValue('pou');
    expect(field).toHaveFocus();
    expect(root.hasAttribute('data-early-search')).toBe(false);
    expect(root.hasAttribute('data-search-ready')).toBe(true);
  });
});
