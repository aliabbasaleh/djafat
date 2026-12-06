// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { NotificationBell } from './NotificationBell';
import { SiteHeader } from './SiteHeader';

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

const NOW = new Date('2026-12-05T12:00:00Z').getTime();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function notification(id: string, type: string, orderId: string, createdAt: string) {
  return {
    id,
    type,
    titleKey: `notification.${type}.title`,
    bodyKey: `notification.${type}.body`,
    data: { orderId },
    referenceAggregate: 'order',
    referenceId: orderId,
    createdAt,
    readAt: null,
  };
}
function order(id: string, code: string) {
  return {
    id,
    code,
    status: 'delivered',
    total: { minor: '4500', currency: 'XAF' },
    restaurantId: 'r-fatime',
    items: [],
    createdAt: minutesAgo(300),
    placedAt: minutesAgo(300),
    deliveredAt: null,
  };
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.pathname = '/';
  nav.router.push.mockReset();
  vi.spyOn(Date, 'now').mockReturnValue(NOW);
});
afterEach(() => {
  vi.restoreAllMocks();
  resetBrowser();
});

describe('SPEC-027-03 — la cloche', () => {
  it('SPEC-027-03-SC01 — 5 non lues : la cloche porte « 5 », lue « Notifications, 5 non lues »', async () => {
    signIn();
    fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 5 });
    render(<NotificationBell />);

    const bell = await screen.findByRole('button', { name: 'Notifications, 5 non lues' });
    expect(bell).toHaveTextContent('5');
  });

  it('SPEC-027-03-SC02 — le panneau, en français : « Commande acceptée » puis « Commande annulée », restaurant, numéro, heure et point de non lue', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 2 });
    fakeApi.notifications.list.mockResolvedValue({
      items: [
        notification('n-1', 'order.confirmed', 'o-1', minutesAgo(3)),
        notification('n-2', 'order.cancelled', 'o-2', minutesAgo(4 * 60)),
      ],
      page: 1,
      limit: 10,
      total: 2,
    });
    // Like the API (`OrdersCustomerQuerySchema`: `limit` from 1 to 25), which answers 422 above.
    fakeApi.orders.listMine.mockImplementation(({ limit }: { limit: number }) =>
      limit > 25
        ? Promise.reject(
            new ApiClientError({ status: 422, code: 'VALIDATION_ERROR', message: 'limit' }),
          )
        : Promise.resolve({
            items: [order('o-1', 'DJF-1001'), order('o-2', 'DJF-1002')],
            page: 1,
            limit,
            total: 2,
          }),
    );
    render(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: 'Notifications, 2 non lues' }));
    const panel = screen.getByRole('dialog', { name: 'Notifications' });
    expect(fakeApi.notifications.list).toHaveBeenCalledWith({ limit: 10 });

    const first = await within(panel).findByRole('button', { name: /^Commande acceptée/ });
    const second = within(panel).getByRole('button', { name: /^Commande annulée/ });
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(first).toHaveTextContent('Chez Fatimé · DJF-1001 · il y a 3 min');
    expect(second).toHaveTextContent('Chez Fatimé · DJF-1002 · il y a 4 h');
    for (const row of [first, second]) {
      expect(row).toHaveAccessibleName(/, non lue/);
      expect(row.querySelector('[aria-hidden="true"]')).not.toBeNull();
    }
    expect(within(panel).getByRole('link', { name: 'Voir mes commandes' })).toHaveAttribute(
      'href',
      '/commandes',
    );
  });

  it('SPEC-027-03-SC03 — toucher « Commande acceptée » la marque lue, ouvre sa commande, et la cloche porte « 4 »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 5 });
    fakeApi.notifications.list.mockResolvedValue({
      items: [notification('n-1', 'order.confirmed', 'o-1', minutesAgo(3))],
      page: 1,
      limit: 10,
      total: 1,
    });
    render(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: 'Notifications, 5 non lues' }));
    fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 4 });
    await user.click(await screen.findByRole('button', { name: /^Commande acceptée/ }));

    expect(fakeApi.notifications.markRead).toHaveBeenCalledWith('n-1');
    expect(nav.router.push).toHaveBeenCalledWith('/commandes/o-1');
    expect(screen.queryByRole('dialog', { name: 'Notifications' })).toBeNull();
    expect(
      await screen.findByRole('button', { name: 'Notifications, 4 non lues' }),
    ).toHaveTextContent('4');
  });

  it('SPEC-027-03 « Erreurs » — « lue » en échec : la commande s’ouvre quand même', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.notifications.unreadCount.mockResolvedValue({ unread: 1 });
    fakeApi.notifications.list.mockResolvedValue({
      items: [notification('n-9', 'payment.failed', 'o-9', minutesAgo(10))],
      page: 1,
      limit: 10,
      total: 1,
    });
    fakeApi.notifications.markRead.mockRejectedValue(new Error('offline'));
    render(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: 'Notifications, 1 non lue' }));
    await user.click(await screen.findByRole('button', { name: /^Paiement refusé/ }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/commandes/o-9'));
  });

  it('SPEC-027-03 « Erreurs » — liste illisible : « Impossible de charger les notifications » et « Réessayer »; aucune : « Aucune notification pour le moment »', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.notifications.list.mockRejectedValueOnce(new Error('offline'));
    render(<NotificationBell />);

    await user.click(await screen.findByRole('button', { name: 'Notifications' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger les notifications',
    );
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText('Aucune notification pour le moment')).toBeInTheDocument();
  });

  it('SPEC-027-03 R4 — le nombre est relu à l’ouverture d’une page et au retour sur l’onglet, sans minuterie', async () => {
    signIn();
    const { rerender } = render(<NotificationBell />);
    await waitFor(() => expect(fakeApi.notifications.unreadCount).toHaveBeenCalledTimes(1));

    nav.pathname = '/restaurants';
    rerender(<NotificationBell />);
    await waitFor(() => expect(fakeApi.notifications.unreadCount).toHaveBeenCalledTimes(2));

    document.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => expect(fakeApi.notifications.unreadCount).toHaveBeenCalledTimes(3));
  });

  it('SPEC-027-03-SC04 — un visiteur : pas de cloche, et aucune route de notifications n’est appelée', async () => {
    render(<SiteHeader logoSrc="/logo.png" />);
    await screen.findByRole('link', { name: 'Panier, vide' });
    expect(screen.queryByRole('button', { name: /^Notifications/ })).toBeNull();
    expect(fakeApi.notifications.unreadCount).not.toHaveBeenCalled();
    expect(fakeApi.notifications.list).not.toHaveBeenCalled();
    expect(fakeApi.notifications.markRead).not.toHaveBeenCalled();
  });
});
