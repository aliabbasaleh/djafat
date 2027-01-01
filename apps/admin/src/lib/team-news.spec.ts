import { describe, expect, it } from 'vitest';
import type { AdminOrderSummary } from '@djafat/sdk';
import type { DeliveryAlert } from './delivery-alerts';
import {
  TEAM_NEWS_KEPT_MS,
  addTeamNews,
  nameTeamNews,
  newsOfAlerts,
  newsOfPayment,
  parseTeamNews,
  readTeamNews,
  teamNotices,
  type TeamNews,
} from './team-news';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-09, F-45).

// 2027-01-02 15:00 in N'Djamena.
const NOW = Date.UTC(2027, 0, 2, 14, 0);
const MIN = 60_000;
const order = (id: string, code: string) => ({ id, code }) as AdminOrderSummary;
const alert = (over: Partial<DeliveryAlert> = {}): DeliveryAlert => ({
  key: 'failed:d1',
  kind: 'failed',
  order: order('o1', 'DJ-1042'),
  since: NOW - 10 * MIN,
  raisedAt: NOW - 10 * MIN,
  reason: 'Client absent, tél. 66 00 00 00',
  deliveryId: 'd1',
  ...over,
});
const news = (over: Partial<TeamNews> = {}): TeamNews => ({
  key: 'failed:d1',
  kind: 'failed',
  orderId: 'o1',
  code: 'DJ-1042',
  at: NOW - 10 * MIN,
  read: false,
  ...over,
});

describe('SPEC-051-09 — la cloche de l’équipe', () => {
  it('SPEC-051-09-SC01 — une alerte de livraison entre dans la cloche, sans les mots du livreur', () => {
    expect(newsOfAlerts([alert()])).toEqual([news()]);
    // Its order is not read yet: it comes at the next reading.
    expect(newsOfAlerts([alert({ order: null })])).toEqual([]);
  });

  it('SPEC-051-09-SC02 — un paiement à vérifier arrive en direct ; le reste du salon est ignoré', () => {
    const payment = newsOfPayment(
      'payment.needs_review',
      { orderId: 'o2', aggregateId: 'p2', occurredAt: '2027-01-02T13:55:00.000Z' },
      NOW,
    );
    expect(payment).toEqual(
      news({ key: 'payment:p2', kind: 'payment', orderId: 'o2', code: null, at: NOW - 5 * MIN }),
    );
    expect(newsOfPayment('delivery.rejected', { orderId: 'o2' }, NOW)).toBeNull();
    expect(newsOfPayment('payment.needs_review', {}, NOW)).toBeNull();
    // Its number once the order is read.
    expect(nameTeamNews([payment!], 'o2', 'DJ-1050')[0]?.code).toBe('DJ-1050');
  });

  it('SPEC-051-09-SC03 — une ligne par événement, la plus récente d’abord, gardée 24 h', () => {
    const list = addTeamNews([], [news()], NOW);
    expect(addTeamNews(list, newsOfAlerts([alert()]), NOW)).toBe(list);
    const later = news({ key: 'payment:p2', kind: 'payment', at: NOW - MIN });
    expect(addTeamNews(list, [later], NOW).map((n) => n.key)).toEqual(['payment:p2', 'failed:d1']);
    expect(addTeamNews(list, [], NOW + TEAM_NEWS_KEPT_MS)).toEqual([]);
  });

  it('SPEC-051-09-SC04 — lue quand le panneau se ferme, ou quand la liste des alertes l’a montrée', () => {
    const list = [news(), news({ key: 'payment:p2', kind: 'payment' })];
    expect(readTeamNews(list, ['failed:d1']).map((n) => n.read)).toEqual([true, false]);
    const all = readTeamNews(list);
    expect(all.every((n) => n.read)).toBe(true);
    expect(readTeamNews(all)).toBe(all);
  });

  it('SPEC-051-09-SC05 — chaque ligne dit quoi et quand, et ouvre sa commande', () => {
    const opened: unknown[] = [];
    const [first, second] = teamNotices(
      [news({ key: 'payment:p2', kind: 'payment', code: null, orderId: 'o2' }), news()],
      NOW,
      (o) => opened.push(o),
    );
    expect(first).toMatchObject({
      title: 'Une commande : paiement à vérifier',
      when: 'à 14:50',
      unread: true,
    });
    expect(second?.title).toBe('Commande DJ-1042 : livraison échouée');
    second?.onOpen?.();
    expect(opened).toEqual([{ id: 'o1', code: 'DJ-1042' }]);
  });

  it('SPEC-051-09-SC06 — ce que l’ordinateur a gardé d’illisible est oublié', () => {
    expect(parseTeamNews(JSON.stringify([news()]))).toEqual([news()]);
    expect(parseTeamNews('{')).toEqual([]);
    expect(parseTeamNews(JSON.stringify([{ key: 'x', kind: 'other' }, null]))).toEqual([]);
  });
});
