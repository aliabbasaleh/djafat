import { describe, expect, it } from 'vitest';
import type { AdminOrderSummary } from '@djafat/sdk';
import { formatMoney } from './format';
import {
  TODAY_MAX_PAGES,
  ndjamenaMidnight,
  readMoreToday,
  readToday,
  stuckLine,
  todayFigures,
  todayTiles,
  todoLines,
  type HomeCounts,
} from './home';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-01: the Accueil).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });
// 2026-12-12 20:30 in N'Djamena (UTC+1) — midnight there is 2026-12-11T23:00:00Z
const NOW = Date.UTC(2026, 11, 12, 19, 30);

const counts: HomeCounts = {
  applications: 3,
  refunds: 1,
  payouts: 1,
  newOrders: 2,
  delivering: 4,
  stuck: 0,
};
const ALL = new Set(['/admin/applications', '/admin/refunds', '/admin/payouts', '/admin/orders']);

const order = (
  code: string,
  status: string,
  createdAt: string,
  minor = '4000',
): AdminOrderSummary => ({
  id: code,
  code,
  status,
  restaurantId: 'r1',
  customerId: 'c1',
  total: xaf(minor),
  createdAt,
});

describe('SPEC-034-01 — l’Accueil', () => {
  it('SPEC-034-01-SC01 — ce qui attend : cinq lignes, leurs nombres et leurs liens ; « — » si illisible', () => {
    const lines = todoLines(counts, ALL);
    expect(lines.map((l) => [l.label, l.count, l.href])).toEqual([
      ['Demandes à vérifier', '3', '/admin/applications'],
      ['Remboursements à faire', '1', '/admin/refunds'],
      ['Versements à envoyer', '1', '/admin/payouts'],
      ['Nouvelles commandes', '2', '/admin/orders?onglet=nouvelles'],
      ['Commandes en livraison', '4', '/admin/orders?onglet=en-livraison'],
    ]);
    // v2: each link is named by its visible label first, then its number (WCAG 2.5.3)
    expect(lines[0]!.a11y).toBe('Demandes à vérifier : 3');
    expect(lines[1]!.a11y).toBe('Remboursements à faire : 1');
    const unread = todoLines({ ...counts, applications: null, refunds: 0 }, ALL);
    expect([unread[0]!.count, unread[0]!.a11y]).toEqual([
      '—',
      'Demandes à vérifier : nombre inconnu',
    ]);
    expect([unread[1]!.count, unread[1]!.zero]).toEqual(['0', true]);
    // not read yet: « … », never « — » (which says unreadable)
    const waiting = todoLines({ ...counts, payouts: undefined }, ALL);
    expect([waiting[2]!.count, waiting[2]!.a11y, waiting[2]!.zero]).toEqual([
      '…',
      'Versements à envoyer : lecture en cours',
      false,
    ]);
  });

  it('SPEC-034-01-SC02 — seulement les lignes des pages que le compte voit (le menu)', () => {
    // pages without Remboursements nor Versements: neither line
    const support = new Set(['/admin/orders', '/admin/phone-order']);
    expect(todoLines(counts, support).map((l) => l.label)).toEqual([
      'Nouvelles commandes',
      'Commandes en livraison',
    ]);
  });

  it('SPEC-034-01-SC03 — aujourd’hui : 5 passées, 2 livrées, 2 annulées ou refusées, 8 800 FCFA livrés', () => {
    expect(new Date(ndjamenaMidnight(NOW)).toISOString()).toBe('2026-12-11T23:00:00.000Z');
    const read = [
      order('A', 'placed', '2026-12-12T19:00:00.000Z'),
      order('B', 'delivered', '2026-12-12T12:00:00.000Z', '4000'),
      order('C', 'cancelled', '2026-12-12T10:00:00.000Z'),
      order('D', 'delivered', '2026-12-12T08:00:00.000Z', '4800'),
      order('E', 'expired', '2026-12-11T23:10:00.000Z'),
      // the day before, 23:50 in N'Djamena
      order('F', 'delivered', '2026-12-11T22:50:00.000Z', '9000'),
    ];
    // the list moved between two pages: B read twice counts once
    const figures = todayFigures([...read.slice(0, 2), read[1]!, ...read.slice(2)], NOW, false);
    expect(figures).toEqual({
      placed: 5,
      delivered: 2,
      notThrough: 2,
      deliveredAmount: xaf('8800'),
      capped: false,
    });
    expect(todayTiles(figures)).toEqual([
      { label: 'Commandes passées', value: '5' },
      { label: 'Livrées', value: '2' },
      { label: 'Annulées ou refusées', value: '2' },
      { label: 'Montant livré', value: formatMoney(xaf('8800')) },
    ]);
    expect(todayTiles(figures)[3]!.value).toMatch(/^8\s800\sFCFA$/u);
    // a page that already reaches yesterday: no more page to read
    expect(readMoreToday(read, 1, 100, NOW)).toBe(false);
  });

  it('SPEC-034-01-SC04 — une journée chargée : « 500 et plus », « au moins », pas de 11e page', () => {
    const page = Array.from({ length: 50 }, (_, i) =>
      order(`P${i}`, i % 2 === 0 ? 'delivered' : 'placed', '2026-12-12T18:00:00.000Z', '1000'),
    );
    expect(readMoreToday(page, 1, 900, NOW)).toBe(true);
    expect(readMoreToday(page, TODAY_MAX_PAGES, 900, NOW)).toBe(false);
    // ten pages of fifty different orders (the scenario's 500), all of today
    const all = Array.from({ length: TODAY_MAX_PAGES }, (_, n) =>
      page.map((o) => ({ ...o, id: `${o.id}-${n}`, code: `${o.code}-${n}` })),
    ).flat();
    const figures = todayFigures(all, NOW, false);
    expect(figures.capped).toBe(true);
    expect(todayTiles(figures).map((t) => t.value)).toEqual([
      '500 et plus',
      'au moins 250',
      'au moins 0',
      `au moins ${formatMoney(xaf('250000'))}`,
    ]);
    // the end of the list (no further page): exact, even without reaching yesterday
    expect(todayFigures(page, NOW, true).capped).toBe(false);
  });

  it('SPEC-034-01-SC04 — la lecture du jour : dix pages au plus, puis plus rien', async () => {
    // 900 orders, all of today: the reading stops after the 10th page
    const asked: number[] = [];
    const busy = await readToday(async (n) => {
      asked.push(n);
      const items = Array.from({ length: 50 }, (_, i) =>
        order(`D${n}-${i}`, 'delivered', '2026-12-12T18:00:00.000Z', '1000'),
      );
      return { items, total: 900 };
    }, NOW);
    expect(asked).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(todayTiles(busy!)[0]!.value).toBe('500 et plus');
    // a quiet day: the first page already reaches yesterday — one read
    const quiet: number[] = [];
    const figures = await readToday(async (n) => {
      quiet.push(n);
      return {
        items: [
          order('T', 'delivered', '2026-12-12T12:00:00.000Z', '4000'),
          order('Y', 'delivered', '2026-12-11T22:50:00.000Z', '9000'),
        ],
        total: 80,
      };
    }, NOW);
    expect(quiet).toEqual([1]);
    expect(figures).toMatchObject({ placed: 1, delivered: 1, capped: false });
    // the page was left: no read, nothing returned
    const left: number[] = [];
    expect(
      await readToday(
        async (n) => {
          left.push(n);
          return { items: [], total: 0 };
        },
        NOW,
        () => false,
      ),
    ).toBeNull();
    expect(left).toEqual([]);
  });

  it('SPEC-034-01-SC05 — la ligne des événements bloqués seulement quand il y en a', () => {
    expect(stuckLine(3)).toBe('3 événements bloqués');
    expect(stuckLine(1)).toBe('1 événement bloqué');
    expect(stuckLine(0)).toBeNull();
    expect(stuckLine(null)).toBeNull();
  });
});
