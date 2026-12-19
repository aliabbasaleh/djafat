// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order, OrderStatus } from '@djafat/sdk';
import type * as SupportContact from '@/lib/support-contact';
import { resetBrowser, signIn } from '@/test/fake-api';
import OrderPage from './page';

/** FEAT-042 (SPEC-042-01): the tracking page — the step first, the code, the map, the help. */

const nav = vi.hoisted(() => ({ router: { push: vi.fn(), replace: vi.fn() } }));
vi.mock('next/navigation', () => ({
  useParams: () => ({ id: 'o-1' }),
  useRouter: () => nav.router,
}));
const fake = vi.hoisted(() => ({ get: vi.fn(), tracking: vi.fn(), deliveryCode: vi.fn() }));
vi.mock('@/lib/api', () => ({
  api: { orders: { get: fake.get, tracking: fake.tracking, deliveryCode: fake.deliveryCode } },
}));
vi.mock('@/lib/realtime', () => ({ useRoomRealtime: () => 'live' }));
vi.mock('@/components/LiveMap', () => ({
  LiveMap: () => <section aria-label="Carte de la livraison" />,
}));
vi.mock('@/components/DoorPayment', () => ({ DoorPayment: () => null }));
vi.mock('@/components/PaymentPicker', () => ({ PaymentPicker: () => null }));
vi.mock('@/components/CancelOrder', () => ({ CancelOrder: () => null }));
vi.mock('@/lib/support-contact', async (importOriginal) => ({
  ...(await importOriginal<typeof SupportContact>()),
  SUPPORT_NUMBERS: { order: '+23566868973', call: '+23522510000' },
}));

const money = (minor: string) => ({ minor, currency: 'XAF' });
function order(status: OrderStatus): Order {
  return {
    id: 'o-1',
    code: 'DJF-1001',
    status,
    currency: 'XAF',
    restaurantId: 'r-fatime',
    subtotal: money('2800'),
    deliveryFee: money('1000'),
    commission: money('0'),
    courierFee: money('0'),
    total: money('3800'),
    expiresAt: null,
    placedAt: '2026-12-19T11:00:00Z',
    deliveredAt: null,
    items: [
      {
        productId: 'p-frites',
        name: 'Frites',
        quantity: 2,
        unitPrice: money('1000'),
        lineTotal: money('2000'),
        options: [],
      },
    ],
    createdAt: '2026-12-19T11:00:00Z',
    updatedAt: '2026-12-19T11:00:00Z',
  } as unknown as Order;
}

beforeEach(() => {
  resetBrowser();
  signIn();
  fake.tracking.mockResolvedValue({ deliveryId: 'd-1' });
  fake.deliveryCode.mockResolvedValue({ code: '4821', expiresAt: '2026-12-19T12:00:00Z' });
});
afterEach(() => vi.clearAllMocks());

/** `a` comes before `b` in the page. */
function before(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('/commandes/[id] — le suivi (FEAT-042)', () => {
  it('SPEC-042-01-SC03 — l’étape d’abord (titre de la page), puis le code, la carte, l’aide, les plats', async () => {
    fake.get.mockResolvedValue(order('on_the_way'));
    render(<OrderPage />);
    const title = await screen.findByRole('heading', {
      level: 1,
      name: 'Le livreur est en route',
    });
    const code = await screen.findByLabelText('Code de livraison');
    expect(code).toHaveTextContent('4821');
    const map = screen.getByLabelText('Carte de la livraison');
    const help = screen.getByRole('heading', { name: 'Un problème avec la commande ?' });
    const dishes = screen.getByText('2× Frites');
    const number = screen.getByText('Commande DJF-1001');

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByText('Merci pour votre commande !')).toBeNull();
    expect(before(number, title)).toBe(true);
    expect(before(title, code)).toBe(true);
    expect(before(code, map)).toBe(true);
    expect(before(map, help)).toBe(true);
    expect(before(help, dishes)).toBe(true);
    // FEAT-042-Q09: the help message names the order, never the delivery code on the screen.
    const chat = screen.getByRole('link', { name: 'Écrire à DJAFAT sur WhatsApp (nouvel onglet)' });
    const message = decodeURIComponent(chat.getAttribute('href') ?? '');
    expect(message).toContain('DJF-1001');
    expect(message).not.toContain('4821');
  });

  it('SPEC-042-01-SC05 — l’aide reste une fois la commande livrée, ou annulée', async () => {
    for (const status of ['delivered', 'cancelled'] as const) {
      fake.get.mockResolvedValue(order(status));
      const { unmount } = render(<OrderPage />);
      await screen.findByRole('heading', { level: 1 });
      expect(
        screen.getByRole('link', { name: 'Écrire à DJAFAT sur WhatsApp (nouvel onglet)' }),
      ).toHaveAttribute('href', expect.stringContaining('DJF-1001'));
      expect(screen.getByRole('link', { name: 'Appeler DJAFAT' })).toBeInTheDocument();
      unmount();
    }
  });
});
