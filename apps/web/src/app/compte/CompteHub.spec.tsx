// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAuthenticated } from '@/lib/auth-storage';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import ComptePage from './page';

const nav = vi.hoisted(() => ({
  search: '',
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/compte',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.search = '';
  nav.router.push.mockReset();
  nav.router.replace.mockReset();
  fakeApi.auth.signOut.mockImplementation(({ clearLocal }: { clearLocal: () => void }) => {
    clearLocal();
    return Promise.resolve({ revoked: true });
  });
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-027-01 R6 — la page Compte', () => {
  it('SPEC-027-01-SC06 — connectée, /compte : son nom, son numéro, Mes adresses, Mon profil, Conditions d’utilisation et Déconnexion, qui ferme la session et ouvre l’accueil', async () => {
    const user = userEvent.setup();
    signIn();
    render(<ComptePage />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getByText('HO')).toBeInTheDocument();
    expect(screen.getByText('Hawa Oumar')).toBeInTheDocument();
    expect(screen.getByText('+235 66 55 54 07')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mes adresses' })).toHaveAttribute('href', '/adresses');
    expect(screen.getByRole('link', { name: 'Mon profil' })).toHaveAttribute('href', '/profil');
    expect(screen.getByRole('link', { name: 'Conditions d’utilisation' })).toHaveAttribute(
      'href',
      '/conditions',
    );
    expect(nav.router.replace).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Déconnexion' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/'));
    expect(fakeApi.auth.signOut).toHaveBeenCalledTimes(1);
    expect(isAuthenticated()).toBe(false);
  });

  it('SPEC-027-01 R6 — sans nom : « Mon compte »', async () => {
    signIn({ id: 'u-2', phone: '+23599000001', fullName: null, roles: ['customer'] });
    render(<ComptePage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getByText('Mon compte')).toBeInTheDocument();
    expect(screen.getByText('+235 99 00 00 01')).toBeInTheDocument();
  });

  it('SPEC-027-01-SC07 — connectée, /compte?redirect=/panier : elle arrive sur /panier, comme aujourd’hui', async () => {
    signIn();
    nav.search = 'redirect=%2Fpanier';
    render(<ComptePage />);
    await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith('/panier'));
    expect(screen.queryByRole('button', { name: 'Déconnexion' })).toBeNull();
  });

  it('SPEC-027-01 R6 — avec inscription dans l’adresse, /compte fait ce qu’il fait aujourd’hui (SPEC-022-08)', async () => {
    signIn();
    nav.search = 'inscription=livreur';
    render(<ComptePage />);
    await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith('/profil?devenir=livreur'));
  });

  it('SPEC-027-01 R6 — un visiteur : la connexion et l’inscription d’aujourd’hui', () => {
    render(<ComptePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Mon compte' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Se connecter' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Créer un compte' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Déconnexion' })).toBeNull();
  });
});
