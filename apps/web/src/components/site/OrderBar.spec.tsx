// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, type OrderStatus } from '@djafat/sdk';
import { clearSession } from '@/lib/auth-storage';
import type { RealtimeChange } from '@/lib/realtime';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { OrderBar } from './OrderBar';

/** FEAT-042 (SPEC-042-02): the « Commande en cours » bar, read from the list, followed live. */

const nav = vi.hoisted(() => ({ pathname: '/restaurants' }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));
/** The live room: the hook records which room it was given and the function a signal calls. */
const live = vi.hoisted(() => ({
  room: null as string | null,
  onChange: null as null | ((change: RealtimeChange) => void | Promise<void>),
}));
vi.mock('@/lib/realtime', () => ({
  useRoomRealtime: (
    room: string | null,
    onChange: (change: RealtimeChange) => void | Promise<void>,
  ) => {
    live.room = room;
    live.onChange = onChange;
    return room ? 'live' : 'offline';
  },
}));

function order(id: string, status: OrderStatus) {
  return {
    id,
    code: `DJF-${id}`,
    status,
    total: { minor: '3800', currency: 'XAF' },
    restaurantId: 'r-fatime',
    items: [{ name: 'Frites', quantity: 2, options: [] }],
    createdAt: '2026-12-19T11:00:00Z',
    placedAt: '2026-12-19T11:00:00Z',
    deliveredAt: null,
  };
}
function list(...items: ReturnType<typeof order>[]) {
  return { items, page: 1, limit: 20, total: items.length };
}
const space = () => document.documentElement.style.getPropertyValue('--djafat-order-bar-space');

beforeEach(() => {
  resetBrowser();
  resetFakeApi();
  nav.pathname = '/restaurants';
  live.room = null;
  live.onChange = null;
});
afterEach(() => {
  vi.useRealTimers();
  document.documentElement.style.removeProperty('--djafat-order-bar-space');
});

describe('OrderBar — la barre « Commande en cours » (FEAT-042)', () => {
  it('SPEC-042-02-SC01 — une commande en route : « Commande en cours · En route » vers son suivi', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'on_the_way')));
    render(<OrderBar />);
    const link = await screen.findByRole('link', { name: /Commande en cours · En route/ });
    expect(link).toHaveAttribute('href', '/commandes/o-1');
    expect(fakeApi.orders.listMine).toHaveBeenCalledWith({ page: 1, limit: 20 });
    expect(live.room).toBe('order:o-1');
    // The bar sets the page's spacing in an effect, after its link is drawn (TEST-15).
    await waitFor(() => expect(space()).not.toBe('0px'));
  });

  it('SPEC-042-02-SC03 — deux commandes en cours : leur nombre, vers la liste', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      list(order('o-2', 'ready'), order('o-1', 'placed'), order('o-0', 'delivered')),
    );
    render(<OrderBar />);
    expect(await screen.findByRole('link', { name: /2 commandes en cours/ })).toHaveAttribute(
      'href',
      '/commandes',
    );
    expect(live.room).toBe('order:o-2');
  });

  it('SPEC-042-02-SC04 — pas de barre sur une page de suivi, ni de canal en double ; de retour sur « Mes commandes », la barre', async () => {
    signIn();
    nav.pathname = '/commandes/o-1';
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'on_the_way')));
    const { rerender } = render(<OrderBar />);
    await act(async () => {});
    // Nothing to show there, so nothing read (review #5).
    expect(fakeApi.orders.listMine).not.toHaveBeenCalled();
    expect(screen.queryByRole('link')).toBeNull();
    expect(live.room).toBeNull();
    expect(space()).toBe('0px');

    nav.pathname = '/commandes';
    rerender(<OrderBar />);
    expect(
      await screen.findByRole('link', { name: /Commande en cours · En route/ }),
    ).toBeInTheDocument();
    expect(live.room).toBe('order:o-1');
  });

  it('SPEC-042-02-SC05 — un visiteur : pas de barre, aucune demande', async () => {
    render(<OrderBar />);
    await act(async () => {});
    expect(screen.queryByRole('link')).toBeNull();
    expect(fakeApi.orders.listMine).not.toHaveBeenCalled();
  });

  it('SPEC-042-02-SC06 — aucune commande en cours : pas de barre', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(
      list(order('o-1', 'delivered'), order('o-0', 'cancelled')),
    );
    render(<OrderBar />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalled());
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('SPEC-042-02-SC07 — un signal du direct relit : « Prête » devient « En route »', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Commande en cours · Prête/ });
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'on_the_way')));
    await act(async () => {
      await live.onChange?.('event');
    });
    expect(screen.getByRole('link', { name: /Commande en cours · En route/ })).toBeInTheDocument();
  });

  it('SPEC-042-02-SC08 — la commande livrée : la barre disparaît', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'on_the_way')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Commande en cours/ });
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'delivered')));
    await act(async () => {
      await live.onChange?.('event');
    });
    expect(screen.queryByRole('link')).toBeNull();
    expect(space()).toBe('0px');
  });

  it('SPEC-042-02-SC09 — une relecture sans réseau garde la barre', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Commande en cours · Prête/ });
    fakeApi.orders.listMine.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'Connexion impossible' }),
    );
    await act(async () => {
      await live.onChange?.('event');
    });
    expect(screen.getByRole('link', { name: /Commande en cours · Prête/ })).toBeInTheDocument();
  });

  it('SPEC-042-02-SC09 — une session finie (401) enlève la barre', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Commande en cours/ });
    fakeApi.orders.listMine.mockRejectedValue(
      new ApiClientError({ status: 401, code: 'UNAUTHENTICATED', message: 'Session expirée' }),
    );
    await act(async () => {
      await live.onChange?.('event');
    });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('SPEC-042-02-SC11 — changer de page relit au plus toutes les 15 s', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    const { rerender } = render(<OrderBar />);
    await screen.findByRole('link', { name: /Commande en cours/ });
    expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(1);

    // Two changes of page within 10 s: one read.
    vi.setSystemTime(new Date('2026-12-19T12:00:20Z'));
    nav.pathname = '/panier';
    rerender(<OrderBar />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(2));
    vi.setSystemTime(new Date('2026-12-19T12:00:30Z'));
    nav.pathname = '/compte';
    rerender(<OrderBar />);
    await act(async () => {});
    expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(2);

    // A third, 20 s later: read again.
    vi.setSystemTime(new Date('2026-12-19T12:00:50Z'));
    nav.pathname = '/restaurants';
    rerender(<OrderBar />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(3));
  });

  it('SPEC-042-02-SC12 — quitter une page de suivi relit toujours (une commande vient d’être passée)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
    signIn();
    nav.pathname = '/panier';
    fakeApi.orders.listMine.mockResolvedValue(list());
    const { rerender } = render(<OrderBar />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(1));

    // « Commander » leads to the new order's page, and the customer goes on browsing.
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-9', 'placed')));
    vi.setSystemTime(new Date('2026-12-19T12:00:03Z'));
    nav.pathname = '/commandes/o-9';
    rerender(<OrderBar />);
    vi.setSystemTime(new Date('2026-12-19T12:00:06Z'));
    nav.pathname = '/restaurants';
    rerender(<OrderBar />);
    expect(
      await screen.findByRole('link', { name: /Commande en cours · Commande reçue/ }),
    ).toHaveAttribute('href', '/commandes/o-9');
  });

  it('SPEC-042-02-SC07 — revenir sur l’onglet relit', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Prête/ });
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'on_the_way')));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await screen.findByRole('link', { name: /En route/ })).toBeInTheDocument();
  });

  it('SPEC-042-02-R4 — la déconnexion (« djafat:auth-changed » sans session) enlève la barre', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Commande en cours/ });
    act(() => clearSession());
    expect(screen.queryByRole('link')).toBeNull();
    expect(space()).toBe('0px');
  });

  it('SPEC-042-02-R3 — une réponse plus ancienne arrivée en dernier ne remplace pas la plus récente', async () => {
    signIn();
    let answerFirst: (value: ReturnType<typeof list>) => void = () => {};
    fakeApi.orders.listMine.mockImplementationOnce(
      () => new Promise((resolve) => (answerFirst = resolve)),
    );
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'on_the_way')));
    render(<OrderBar />);
    await waitFor(() => expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(1));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await screen.findByRole('link', { name: /En route/ });
    await act(async () => {
      answerFirst(list(order('o-1', 'ready')));
      await Promise.resolve();
    });
    expect(screen.getByRole('link', { name: /En route/ })).toBeInTheDocument();
  });

  it('SPEC-042-02-R2 — la connexion du direct juste après une lecture ne relit pas ; un événement, si', async () => {
    signIn();
    fakeApi.orders.listMine.mockResolvedValue(list(order('o-1', 'ready')));
    render(<OrderBar />);
    await screen.findByRole('link', { name: /Prête/ });
    expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(1);
    await act(async () => {
      await live.onChange?.('connect');
    });
    expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(1);
    await act(async () => {
      await live.onChange?.('event');
    });
    expect(fakeApi.orders.listMine).toHaveBeenCalledTimes(2);
  });
});
