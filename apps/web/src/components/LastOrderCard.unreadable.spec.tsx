// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { LastOrderCard } from './LastOrderCard';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
});
afterEach(() => {
  resetBrowser();
});

/**
 * Its own file: the public list is read once per page load (a module keeps it), so a failed read
 * must be the first read of a fresh module.
 */
describe('SPEC-043-03 — liste publique illisible', () => {
  it('SPEC-043-03-SC03 — la liste publique ne se charge pas : pas de carte, aucun message', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue({
      items: [
        {
          id: 'o-derniere',
          code: 'DJF-4001',
          status: 'delivered',
          total: { minor: '3500', currency: 'XAF' },
          restaurantId: 'r-fatime',
          items: [{ name: 'Frites', quantity: 2, options: [] }],
          createdAt: '2026-12-18T11:00:00Z',
          placedAt: '2026-12-18T11:00:00Z',
          deliveredAt: '2026-12-18T11:40:00Z',
        },
      ],
      page: 1,
      limit: 1,
      total: 1,
    });
    fakeApi.catalog.listRestaurants.mockRejectedValue(new Error('offline'));
    render(<LastOrderCard />);

    await waitFor(() => expect(fakeApi.catalog.listRestaurants).toHaveBeenCalled());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 30));
    });
    expect(screen.queryByRole('region', { name: 'Votre dernière commande' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
