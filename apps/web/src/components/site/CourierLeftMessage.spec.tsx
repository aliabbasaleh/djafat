// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { OrderStatus } from '@djafat/sdk';
import { ToastProvider } from '@djafat/ui';
import type { RealtimeChange } from '@/lib/realtime';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { CourierLeftMessage } from './CourierLeftMessage';
import { OrderBar } from './OrderBar';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-05, F-11).

const nav = vi.hoisted(() => ({ pathname: '/restaurants', push: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => nav,
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));
const live = vi.hoisted(() => ({
  onChange: null as null | ((change: RealtimeChange) => void | Promise<void>),
}));
vi.mock('@/lib/realtime', () => ({
  useRoomRealtime: (_room: string | null, onChange: typeof live.onChange) => {
    live.onChange = onChange;
    return 'live';
  },
}));

const MESSAGE = 'Le livreur est parti avec votre commande.';
function orderIs(status: OrderStatus) {
  fakeApi.orders.listMine.mockResolvedValue({
    items: [
      {
        id: 'o-1',
        code: 'DJF-1',
        status,
        total: { minor: '3800', currency: 'XAF' },
        restaurantId: 'r-fatime',
        items: [],
        createdAt: '2027-01-01T11:00:00Z',
        placedAt: '2027-01-01T11:00:00Z',
        deliveredAt: null,
      },
    ],
    page: 1,
    limit: 20,
    total: 1,
  });
}
const site = () => (
  <ToastProvider>
    <OrderBar />
    <CourierLeftMessage />
  </ToastProvider>
);
const signal = () =>
  act(async () => {
    await live.onChange?.('event');
  });
const tabIs = (state: 'visible' | 'hidden') => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

beforeEach(() => {
  resetBrowser();
  resetFakeApi();
  nav.pathname = '/restaurants';
  nav.push.mockReset();
  signIn();
});
afterEach(() => vi.restoreAllMocks());

describe('SPEC-051-05 — « Le livreur est parti avec votre commande »', () => {
  it('SPEC-051-05-SC01 — dit une fois, quand le livreur part ; « Suivre » ouvre la commande', async () => {
    orderIs('courier_assigned');
    render(site());
    await screen.findByRole('link', { name: /Livreur trouvé/ });
    expect(screen.queryByText(MESSAGE)).toBeNull();

    orderIs('on_the_way');
    await signal();
    expect(screen.getAllByText(MESSAGE)).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Suivre' }));
    expect(nav.push).toHaveBeenCalledWith('/commandes/o-1');

    await signal();
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('SPEC-051-05-SC02 — déjà en route à l’ouverture du site : la barre suffit', async () => {
    orderIs('on_the_way');
    render(site());
    await screen.findByRole('link', { name: /En route/ });
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('SPEC-051-05-SC03 — vu sur la page de la commande : pas répété en la quittant', async () => {
    orderIs('ready');
    const { rerender } = render(site());
    await screen.findByRole('link', { name: /Prête/ });
    nav.pathname = '/commandes/o-1';
    rerender(site());
    orderIs('on_the_way');
    nav.pathname = '/restaurants';
    rerender(site());
    await screen.findByRole('link', { name: /En route/ });
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('SPEC-051-05-SC03 — une lecture partie avant l’ouverture de la page ne le fait pas répéter', async () => {
    orderIs('ready');
    const { rerender } = render(site());
    await screen.findByRole('link', { name: /Prête/ });
    const stillReady: unknown = await fakeApi.orders.listMine();
    let answer: () => void = () => undefined;
    fakeApi.orders.listMine.mockReturnValue(
      new Promise((resolve) => {
        answer = () => resolve(stillReady);
      }),
    );
    act(() => void live.onChange?.('event'));
    nav.pathname = '/commandes/o-1';
    rerender(site());
    await act(async () => {
      answer();
      await Promise.resolve();
    });
    orderIs('on_the_way');
    nav.pathname = '/restaurants';
    rerender(site());
    await screen.findByRole('link', { name: /En route/ });
    expect(screen.queryByText(MESSAGE)).toBeNull();
  });

  it('SPEC-051-05-SC04 — sur un autre onglet : dit au retour', async () => {
    orderIs('ready');
    render(site());
    await screen.findByRole('link', { name: /Prête/ });
    tabIs('hidden');
    orderIs('picked_up');
    await signal();
    expect(screen.queryByText(MESSAGE)).toBeNull();
    tabIs('visible');
    await waitFor(() => expect(screen.getByText(MESSAGE)).toBeInTheDocument());
  });
});
