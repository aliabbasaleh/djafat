import { describe, expect, it } from 'vitest';
import type { AdminOrderSummary, Order } from '@djafat/sdk';
import { formatMoney } from './format';
import {
  ORDER_STATUS_WORDS,
  ORDER_TABS,
  cancelReasonProblem,
  cancelledMessage,
  canCancel,
  mergedOrders,
  nextReading,
  orderDetail,
  orderLine,
  statusWords,
  statesWithMore,
  tabCount,
  tabOf,
} from './orders';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-02, SPEC-034-03: the Commandes page).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });
// 2026-12-12 20:30 in N'Djamena (UTC+1)
const NOW = Date.UTC(2026, 11, 12, 19, 30);

const summary = (code: string, status: string, createdAt: string): AdminOrderSummary => ({
  id: `id-${code}`,
  code,
  status,
  restaurantId: 'r1',
  customerId: 'c1',
  total: xaf('4000'),
  createdAt,
});

describe('SPEC-034-02 — Commandes : onglets, états en mots, ordre exact', () => {
  it('SPEC-034-02-SC01 — les onglets dans l’ordre et leurs nombres (somme des états)', () => {
    expect(ORDER_TABS.map((tab) => [tab.label, tab.statuses])).toEqual([
      ['Toutes', []],
      ['À payer', ['awaiting_payment']],
      ['Nouvelles', ['placed']],
      ['En préparation', ['confirmed', 'preparing']],
      ['Prêtes', ['ready']],
      ['En livraison', ['courier_assigned', 'picked_up', 'on_the_way']],
      ['Livrées', ['delivered']],
      ['Annulées', ['cancelled', 'rejected', 'expired']],
    ]);
    // 1 à payer, 2 nouvelles, 1 + 2 en préparation, 3 prêtes, 1 + 0 + 2 en livraison, 20 livrées, 4 + 0 + 1 annulées
    expect([tabCount([1]), tabCount([2]), tabCount([1, 2]), tabCount([3])]).toEqual([1, 2, 3, 3]);
    expect([tabCount([1, 0, 2]), tabCount([20]), tabCount([4, 0, 1])]).toEqual([3, 20, 5]);
    // one state unreadable: the tab's number is unknown
    expect(tabCount([1, null])).toBeNull();
    expect(tabOf('nouvelles').label).toBe('Nouvelles');
    expect(tabOf('inconnu').key).toBe('toutes');
    expect(tabOf(null).key).toBe('toutes');
  });

  it('SPEC-034-02-SC02 — chaque état en mots, jamais le code', () => {
    expect(ORDER_STATUS_WORDS).toEqual({
      draft: 'Brouillon',
      awaiting_payment: 'À payer',
      placed: 'Nouvelle',
      confirmed: 'Acceptée',
      preparing: 'En préparation',
      ready: 'Prête',
      courier_assigned: 'Livreur trouvé',
      picked_up: 'Récupérée',
      on_the_way: 'En route',
      delivered: 'Livrée',
      cancelled: 'Annulée',
      rejected: 'Refusée',
      expired: 'Expirée',
    });
    expect(statusWords('delivered')).toEqual({ words: 'Livrée', tone: 'success' });
    expect(statusWords('awaiting_payment').tone).toBe('warning');
    expect(statusWords('cancelled').tone).toBe('danger');
    // a state the server adds later: its code rather than nothing
    expect(statusWords('returned').words).toBe('returned');
  });

  it('SPEC-034-02-SC03 — un onglet de plusieurs états garde l’ordre exact, les plus récentes d’abord', () => {
    // « En livraison »: courier_assigned has more to read (its oldest read is 19:00), on_the_way is all read
    const assigned = {
      items: [
        summary('A1', 'courier_assigned', '2026-12-12T19:20:00.000Z'),
        summary('A2', 'courier_assigned', '2026-12-12T19:00:00.000Z'),
      ],
      total: 60,
    };
    const onTheWay = {
      items: [
        summary('W1', 'on_the_way', '2026-12-12T19:25:00.000Z'),
        summary('W2', 'on_the_way', '2026-12-12T19:10:00.000Z'),
        summary('W3', 'on_the_way', '2026-12-12T18:00:00.000Z'),
      ],
      total: 3,
    };
    const merged = mergedOrders([assigned, { items: [], total: 0 }, onTheWay]);
    // W3 (18:00) is older than the oldest courier_assigned read: it waits for « Afficher plus »
    expect(merged.visible.map((o) => o.code)).toEqual(['W1', 'A1', 'W2', 'A2']);
    expect(merged.hasMore).toBe(true);
    // everything read: everything shown, still newest first
    const done = mergedOrders([{ ...assigned, total: 2 }, onTheWay]);
    expect(done.visible.map((o) => o.code)).toEqual(['W1', 'A1', 'W2', 'A2', 'W3']);
    expect(done.hasMore).toBe(false);
    // « Afficher plus » reads the next page of courier_assigned only
    expect(
      statesWithMore({
        courier_assigned: { ...assigned, page: 1 },
        picked_up: { items: [], total: 0, page: 1 },
        on_the_way: { ...onTheWay, page: 1 },
      }),
    ).toEqual(['courier_assigned']);
  });

  it('SPEC-034-02-SC07 — « Afficher plus » quand la liste a bougé : aucune commande deux fois', () => {
    const at = (minute: number) => `2026-12-12T18:${String(minute).padStart(2, '0')}:00.000Z`;
    // page 1: P50..P1 (50 orders, newest first) of 60
    const first = Array.from({ length: 50 }, (_, i) => summary(`P${60 - i}`, 'placed', at(59 - i)));
    const reading = { items: first, total: 60, page: 1 };
    // a new order arrived meanwhile: page 2 starts with the last order of page 1 again
    const second = [
      first.at(-1)!,
      ...Array.from({ length: 10 }, (_, i) => summary(`P${10 - i}`, 'placed', at(9 - i))),
    ];
    const next = nextReading(reading, { items: second, total: 61 }, 50);
    expect(next.items).toHaveLength(60);
    expect(new Set(next.items.map((o) => o.id)).size).toBe(60);
    expect(next.page).toBe(2);
    // a short page ends the state: nothing more to read, no « Afficher plus » left
    expect(next.total).toBe(60);
    expect(mergedOrders([next]).hasMore).toBe(false);
    // a full page keeps the server's total: more to read
    const many = Array.from({ length: 100 }, (_, i) =>
      summary(
        `Q${100 - i}`,
        'placed',
        new Date(Date.UTC(2026, 11, 12, 17) - i * 60_000).toISOString(),
      ),
    );
    const full = nextReading(
      { items: many.slice(0, 50), total: 200, page: 1 },
      { items: many.slice(50, 100), total: 200 },
      50,
    );
    expect([full.items.length, full.total, full.page]).toEqual([100, 200, 2]);
    expect(mergedOrders([full]).hasMore).toBe(true);
  });

  it('SPEC-034-02-SC04 — une ligne : numéro, restaurant, état, total, heure', () => {
    const line = orderLine(
      summary('DJF-8F90FE57AD', 'courier_assigned', '2026-12-12T19:05:00.000Z'),
      new Map([['r1', 'Chez Fatimé']]),
      NOW,
    );
    expect(line).toEqual({
      id: 'id-DJF-8F90FE57AD',
      code: 'DJF-8F90FE57AD',
      restaurant: 'Chez Fatimé',
      status: { words: 'Livreur trouvé', tone: 'info' },
      total: formatMoney(xaf('4000')),
      time: '20:05',
    });
    expect(line.total).toMatch(/^4\s000\sFCFA$/u);
    // another day: the date with the time
    expect(
      orderLine(summary('X', 'ready', '2026-12-11T16:56:00.000Z'), new Map(), NOW),
    ).toMatchObject({ restaurant: 'Restaurant inconnu', time: '11 déc., 17:56' });
  });
});

const order = (over: Partial<Order> = {}): Order => ({
  id: 'o1',
  code: 'DJF-8F90FE57AD',
  status: 'courier_assigned',
  currency: 'XAF',
  customerId: 'c1',
  restaurantId: 'r1',
  // `GET /orders/:id` sends no courier today (OrderDto): no `courierId` here (SPEC-034-03 v2)
  subtotal: xaf('4000'),
  deliveryFee: xaf('1000'),
  commission: xaf('400'),
  courierFee: xaf('1000'),
  total: xaf('5000'),
  expiresAt: null,
  placedAt: '2026-12-12T19:06:00.000Z',
  deliveredAt: null,
  items: [
    {
      productId: 'p1',
      name: 'Poulet braisé',
      unitPrice: xaf('1500'),
      quantity: 2,
      lineTotal: xaf('3000'),
      options: [{ optionId: 'o1', name: 'Piment', priceDelta: xaf('0') }],
    },
    {
      productId: 'p2',
      name: 'Jus de bissap',
      unitPrice: xaf('1000'),
      quantity: 1,
      lineTotal: xaf('1000'),
      options: [],
    },
  ],
  createdAt: '2026-12-12T19:05:00.000Z',
  updatedAt: '2026-12-12T19:10:00.000Z',
  ...over,
});

describe('SPEC-034-03 — le panneau d’une commande et son annulation', () => {
  it('SPEC-034-03-SC01 — les plats avec l’option, les cinq montants, le client, les heures ; pas de livreur tant que le serveur ne le donne pas', () => {
    const detail = orderDetail(
      order(),
      {
        restaurant: 'Chez Fatimé',
        customer: { fullName: 'Idriss Saleh', phone: '+23566555402' },
        courier: { fullName: 'Livreur Test', phone: '+23566000002' },
      },
      NOW,
    );
    expect(detail.title).toBe('Commande DJF-8F90FE57AD');
    expect(detail.status.words).toBe('Livreur trouvé');
    expect(detail.restaurant).toBe('Chez Fatimé');
    expect(detail.customer).toBe('Idriss Saleh · +23566555402');
    // v2: the server does not say who delivers: no « Livreur » line, even with a courier read
    expect(detail.courier).toBeNull();
    // once the server sends `courierId` (the owner's list), the line appears by itself
    expect(
      orderDetail(
        order({ courierId: 'k1' }),
        {
          restaurant: 'Chez Fatimé',
          customer: null,
          courier: { fullName: 'Livreur Test', phone: '+23566000002' },
        },
        NOW,
      ).courier,
    ).toBe('Livreur Test · +23566000002');
    expect(detail.dishes).toEqual([
      { quantity: 2, name: 'Poulet braisé', options: 'Piment', amount: formatMoney(xaf('3000')) },
      { quantity: 1, name: 'Jus de bissap', options: null, amount: formatMoney(xaf('1000')) },
    ]);
    expect(detail.amounts).toEqual([
      { label: 'Sous-total', value: formatMoney(xaf('4000')) },
      { label: 'Livraison', value: formatMoney(xaf('1000')) },
      { label: 'Commission DJAFAT', value: formatMoney(xaf('400')) },
      { label: 'Part du livreur', value: formatMoney(xaf('1000')) },
      { label: 'Total', value: formatMoney(xaf('5000')) },
    ]);
    expect(detail.times).toEqual([
      { label: 'Créée', value: '20:05' },
      { label: 'Passée', value: '20:06' },
    ]);
    // unreadable people: « — »; no courier on the order: no courier line
    const unknown = orderDetail(
      order({ status: 'awaiting_payment', expiresAt: '2026-12-12T19:20:00.000Z' }),
      { restaurant: 'Chez Fatimé', customer: null, courier: null },
      NOW,
    );
    expect([unknown.customer, unknown.courier]).toEqual(['—', null]);
    expect(unknown.times.at(-1)).toEqual({ label: 'Expire', value: '20:20' });
  });

  it('SPEC-034-03-SC02 — « Annuler la commande » pour `ready`, pas pour `on_the_way`', () => {
    expect(canCancel('ready')).toBe(true);
    expect(canCancel('on_the_way')).toBe(false);
    expect(
      ['awaiting_payment', 'placed', 'confirmed', 'preparing', 'ready', 'courier_assigned'].every(
        canCancel,
      ),
    ).toBe(true);
    expect(['picked_up', 'delivered', 'cancelled', 'rejected', 'expired'].some(canCancel)).toBe(
      false,
    );
    expect(
      orderDetail(
        order({ status: 'on_the_way' }),
        {
          restaurant: '',
          customer: null,
          courier: null,
        },
        NOW,
      ).cancellable,
    ).toBe(false);
  });

  it('SPEC-034-03-SC03 — la raison : obligatoire, 500 caractères au plus', () => {
    expect(cancelReasonProblem('')).toBe('Indiquez la raison.');
    expect(cancelReasonProblem('   ')).toBe('Indiquez la raison.');
    expect(cancelReasonProblem('x'.repeat(501))).toBe('500 caractères au plus.');
    expect(cancelReasonProblem('Client injoignable')).toBeNull();
    expect(cancelledMessage('DJF-8F90FE57AD')).toBe(
      'Commande DJF-8F90FE57AD annulée. Si elle était payée, le remboursement est lancé (voir Remboursements pour les portefeuilles marchands).',
    );
  });
});
