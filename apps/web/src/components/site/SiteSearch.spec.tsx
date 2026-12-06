// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetBrowser, resetFakeApi } from '@/test/fake-api';
import { SiteSearch } from './SiteSearch';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const FIELD = 'Rechercher un restaurant ou une catégorie';

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.router.push.mockReset();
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
});
