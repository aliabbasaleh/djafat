// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetBrowser, resetFakeApi } from '@/test/fake-api';

// The help line reads DJAFAT's order number when the page module loads (a build setting).
vi.hoisted(() => {
  process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] = '+23566868973';
});
const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/compte',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const { default: ComptePage } = await import('./page');

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
});

describe('SPEC-029-01 — « Mon compte », l’écran de connexion du site', () => {
  it('SPEC-029-01-SC01 — la photo décorative et sa phrase, puis « Mon compte » et ses onglets ; aucun second logo', () => {
    const { container } = render(<ComptePage />);
    expect(
      screen.getByText('Vos plats préférés de N’Djamena, livrés chez vous.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Espèces ou mobile money · suivi de la commande en direct'),
    ).toBeInTheDocument();
    const photo = container.querySelector('img');
    expect(photo).toHaveAttribute('alt', '');
    expect(screen.getByRole('heading', { level: 1, name: 'Mon compte' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Se connecter' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /djafat|logo/i })).toBeNull();
  });

  it('SPEC-029-01-SC03 — la ligne d’aide : « Écrivez-nous sur WhatsApp », le numéro des commandes, dans un nouvel onglet', () => {
    render(<ComptePage />);
    expect(screen.getByText(/Besoin d’aide/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Écrivez-nous sur WhatsApp' });
    expect(link).toHaveAttribute('href', 'https://wa.me/23566868973');
    expect(link).toHaveAttribute('target', '_blank');
  });
});
