// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, resetBrowser, resetFakeApi } from '@/test/fake-api';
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

/**
 * Its own file: the catalogue is read once per page load (a module keeps it), so a failed read
 * must be the first read of a fresh module.
 */
describe('SPEC-027-02 — catalogue illisible', () => {
  it('SPEC-027-02 « Erreurs » — catalogue illisible : pas de suggestions, aucun message ; Entrée ouvre toujours les résultats', async () => {
    const user = userEvent.setup();
    fakeApi.catalog.listRestaurants.mockRejectedValue(new Error('offline'));
    render(<SiteSearch />);
    const field = screen.getByRole('searchbox', { name: FIELD });

    await user.type(field, 'fat');
    expect(screen.queryByRole('link', { name: /Chez Fatimé/ })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    await user.type(field, '{Enter}');
    expect(nav.router.push).toHaveBeenCalledWith('/restaurants?search=fat');
  });
});
