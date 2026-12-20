// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MobileNav } from '@djafat/ui';
import { accountCart, fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { SiteHeader } from './SiteHeader';
import { SITE_TABS } from './site-tabs';

const nav = vi.hoisted(() => ({
  pathname: '/',
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const MOURSAL = {
  id: 'a-maison',
  label: 'Maison',
  quartier: 'Moursal',
  street: null,
  isDefault: true,
};
const CHAGOUA = {
  id: 'a-bureau',
  label: 'Bureau',
  quartier: 'Chagoua',
  street: null,
  isDefault: false,
};

function renderBar() {
  return render(<SiteHeader logoSrc="/logo.png" />);
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.pathname = '/';
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-027-01 — la barre du site', () => {
  it('SPEC-027-01-SC01 — téléphone, cliente connectée : logo, « Livrer à Moursal », loupe, cloche, « Panier, 2 plats », et les quatre onglets', async () => {
    signIn();
    fakeApi.addresses.list.mockResolvedValue([MOURSAL]);
    fakeApi.cart.getCart.mockResolvedValue(accountCart(2, 2250));
    renderBar();

    const bar = screen.getByRole('banner');
    expect(within(bar).getByRole('link', { name: 'DJAFAT — accueil' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(
      await within(bar).findByRole('button', { name: /^Livrer à Moursal/ }),
    ).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: 'Rechercher' })).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: /^Notifications/ })).toBeInTheDocument();
    expect(await within(bar).findByRole('link', { name: 'Panier, 2 plats' })).toHaveAttribute(
      'href',
      '/panier',
    );

    render(<MobileNav items={SITE_TABS} />);
    const tabs = screen.getByRole('navigation', { name: 'Navigation' });
    expect(
      within(tabs)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Accueil', 'Restaurants', 'Commandes', 'Compte']);
    expect(within(tabs).getByRole('link', { name: 'Accueil' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('SPEC-027-01-SC02 — téléphone, visiteur : « Livrer chez vous », la loupe et le panier, sans cloche', async () => {
    renderBar();
    const bar = screen.getByRole('banner');
    expect(within(bar).getByText('Livrer')).toBeInTheDocument();
    expect(within(bar).getByText('chez vous')).toBeInTheDocument();
    expect(within(bar).queryByText(/Djamena/)).toBeNull();
    // No panel for a visitor: the place is not a button.
    expect(within(bar).queryByRole('button', { name: /^Livrer/ })).toBeNull();
    expect(within(bar).getByRole('button', { name: 'Rechercher' })).toBeInTheDocument();
    expect(await within(bar).findByRole('link', { name: 'Panier, vide' })).toBeInTheDocument();
    expect(within(bar).queryByRole('button', { name: /^Notifications/ })).toBeNull();
  });

  it.each([
    ['/restaurants/chez-fatime', 'Restaurants'],
    ['/commandes/o-1', 'Commandes'],
    ['/adresses', 'Compte'],
    ['/profil', 'Compte'],
  ])('SPEC-027-01-SC03 — sur %s, l’onglet %s porte aria-current="page"', (pathname, tab) => {
    nav.pathname = pathname;
    render(<MobileNav items={SITE_TABS} />);
    const tabs = screen.getByRole('navigation', { name: 'Navigation' });
    for (const link of within(tabs).getAllByRole('link')) {
      if (link.textContent === tab) expect(link).toHaveAttribute('aria-current', 'page');
      else expect(link).not.toHaveAttribute('aria-current');
    }
  });

  it('SPEC-027-01-SC04 — choisir « Bureau · Chagoua » la rend adresse par défaut, ferme le panneau, et la barre dit « Livrer à Chagoua »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.addresses.list.mockResolvedValue([MOURSAL, CHAGOUA]);
    renderBar();

    await user.click(await screen.findByRole('button', { name: /^Livrer à Moursal/ }));
    const panel = screen.getByRole('dialog', { name: 'Livrer à' });
    expect(
      within(panel).getByRole('button', { name: /Maison · Moursal, adresse choisie/ }),
    ).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Gérer mes adresses' })).toHaveAttribute(
      'href',
      '/adresses',
    );
    expect(within(panel).getByRole('link', { name: 'Ajouter une adresse' })).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Bureau · Chagoua' }));
    expect(fakeApi.addresses.setDefault).toHaveBeenCalledWith('a-bureau');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Livrer à' })).toBeNull());
    expect(screen.getByRole('button', { name: /^Livrer à Chagoua/ })).toBeInTheDocument();
  });

  it('SPEC-027-01 R4 — cliente connectée sans adresse : « Livrer chez vous », dont le panneau propose « Ajouter une adresse »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.addresses.list.mockResolvedValue([]);
    renderBar();

    await user.click(await screen.findByRole('button', { name: /^Livrer chez vous/ }));
    const panel = screen.getByRole('dialog', { name: 'Livrer à' });
    expect(within(panel).getByRole('link', { name: 'Ajouter une adresse' })).toBeInTheDocument();
  });

  it('SPEC-027-01 « Erreurs » — un changement d’adresse refusé garde le panneau ouvert avec « Impossible de changer d’adresse »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.addresses.list.mockResolvedValue([MOURSAL, CHAGOUA]);
    fakeApi.addresses.setDefault.mockRejectedValue(new Error('offline'));
    renderBar();

    await user.click(await screen.findByRole('button', { name: /^Livrer à Moursal/ }));
    await user.click(screen.getByRole('button', { name: 'Bureau · Chagoua' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de changer d’adresse');
    expect(screen.getByRole('dialog', { name: 'Livrer à' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Livrer à Moursal/ })).toBeInTheDocument();
  });

  it('SPEC-027-01-SC05 — ordinateur : Restaurants, Mes commandes, le champ de recherche, la cloche, le panier et les initiales, qui ouvrent Mon profil, Mes adresses et Déconnexion', async () => {
    const user = userEvent.setup();
    signIn();
    nav.pathname = '/restaurants';
    renderBar();

    const bar = screen.getByRole('banner');
    const links = within(bar).getByRole('navigation', { name: 'Navigation principale' });
    expect(
      within(links)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Restaurants', 'Mes commandes']);
    expect(within(links).getByRole('link', { name: 'Restaurants' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(bar).getByRole('searchbox', { name: 'Rechercher un restaurant ou une catégorie' }),
    ).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: /^Notifications/ })).toBeInTheDocument();
    expect(await within(bar).findByRole('link', { name: /^Panier/ })).toBeInTheDocument();

    const account = within(bar).getByRole('button', { name: 'Mon compte, Hawa Oumar' });
    expect(account).toHaveTextContent('HO');
    await user.click(account);
    const menu = screen.getByRole('dialog', { name: 'Mon compte' });
    expect(within(menu).getByRole('link', { name: 'Mon profil' })).toHaveAttribute(
      'href',
      '/profil',
    );
    expect(within(menu).getByRole('link', { name: 'Mes adresses' })).toHaveAttribute(
      'href',
      '/adresses',
    );
    expect(within(menu).getByRole('button', { name: 'Déconnexion' })).toBeInTheDocument();
  });

  it('SPEC-027-01-SC05 — ordinateur, visiteur : un bouton « Compte » vers /compte remplace le menu', () => {
    renderBar();
    const bar = screen.getByRole('banner');
    expect(within(bar).getByRole('link', { name: 'Compte' })).toHaveAttribute('href', '/compte');
    expect(within(bar).queryByRole('button', { name: /^Mon compte/ })).toBeNull();
  });

  it('SPEC-027-01-SC08 — « Livrer à » ouvert au clavier : Échap le ferme et rend le focus à « Livrer à »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.addresses.list.mockResolvedValue([MOURSAL, CHAGOUA]);
    renderBar();

    const trigger = await screen.findByRole('button', { name: /^Livrer à Moursal/ });
    trigger.focus();
    await user.keyboard('{Enter}');
    const panel = screen.getByRole('dialog', { name: 'Livrer à' });
    expect(panel.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Livrer à' })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('SPEC-027-01 R7 — « Aller au contenu » est le premier arrêt et mène au contenu', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.tab();
    const skip = screen.getByRole('link', { name: 'Aller au contenu' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#contenu');
  });

  it('FEAT-041 revue #11 — ce qui colle sous la barre suit sa vraie hauteur (texte agrandi : 84 px), puis la reprend', () => {
    let resized: () => void = () => {};
    class FakeResizeObserver {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    let height = 69;
    const offset = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(() => height);
    try {
      const { unmount } = renderBar();
      const root = document.documentElement;
      expect(root.style.getPropertyValue('--djafat-site-header-height')).toBe('69px');
      height = 84;
      resized();
      expect(root.style.getPropertyValue('--djafat-site-header-height')).toBe('84px');
      unmount();
      expect(root.style.getPropertyValue('--djafat-site-header-height')).toBe('');
    } finally {
      offset.mockRestore();
      vi.unstubAllGlobals();
    }
  });
});
