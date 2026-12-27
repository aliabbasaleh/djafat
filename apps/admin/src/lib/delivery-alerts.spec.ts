import type { AdminOrderSummary } from '@djafat/sdk';
import { describe, expect, it } from 'vitest';
import {
  DATES_PER_READING,
  NO_FAILED,
  addFailed,
  alertAnnouncement,
  alertSentence,
  alertWhen,
  barWords,
  deliveryAlerts,
  failedFrom,
  failedKey,
  markSeen,
  newAlerts,
  ordersToDate,
  readFailed,
  seesDeliveryAlerts,
  type FailedDelivery,
} from './delivery-alerts';

// FEAT-049 — docs/features/FEAT-049-admin-alertes-livraison (SPEC-049-01, 02, 03).

const NOW = Date.parse('2026-12-27T13:30:00.000Z'); // 14:30 in N'Djamena
const MINUTE = 60_000;
const ago = (ms: number) => new Date(NOW - ms).toISOString();

const order = (id: string, placedAgoMs = 40 * MINUTE): AdminOrderSummary => ({
  id,
  code: `DJF-${id.toUpperCase()}`,
  status: 'ready',
  restaurantId: 'r1',
  customerId: 'c1',
  total: { minor: '1500', currency: 'XAF' },
  createdAt: ago(placedAgoMs),
});
const failure = (deliveryId: string, agoMs: number): FailedDelivery => ({
  deliveryId,
  orderId: `o-${deliveryId}`,
  at: ago(agoMs),
});
const alertsOf = (
  input: Partial<Parameters<typeof deliveryAlerts>[0]>,
  now = NOW,
): ReturnType<typeof deliveryAlerts> =>
  deliveryAlerts(
    { ready: [], readySince: new Map(), failed: [], details: new Map(), ...input },
    now,
  );

describe('SPEC-049-01 — pas de livreur', () => {
  it('SPEC-049-01-SC01 — « Prête » depuis 4 min 59 s : rien ; depuis 5 min : « pas de livreur depuis 5 min »', () => {
    const ready = [order('a')];
    const readySince = new Map([['a', NOW - 5 * MINUTE]]);
    expect(alertsOf({ ready, readySince }, NOW - 1_000)).toEqual([]);
    const [alert, ...others] = alertsOf({ ready, readySince });
    expect(others).toEqual([]);
    expect(alertSentence(alert!, NOW)).toBe('Commande DJF-A : pas de livreur depuis 5 min');
    expect(alert!.deliveryId).toBeNull(); // R4: nothing to press, it goes away by itself
  });

  it('SPEC-049-01-SC01 — une date pas encore lue : pas d’alerte ; plus « Prête » : l’alerte part', () => {
    expect(alertsOf({ ready: [order('a')] })).toEqual([]);
    expect(alertsOf({ readySince: new Map([['a', NOW - 9 * MINUTE]]) })).toEqual([]);
  });

  it('SPEC-049-01-SC02 — la date lue pour la seule commande passée depuis 5 min et encore inconnue', () => {
    const recent = order('recent', 3 * MINUTE);
    const known = order('known', 20 * MINUTE);
    const fresh = order('fresh', 20 * MINUTE);
    expect(
      ordersToDate([recent, known, fresh], new Map([['known', NOW - MINUTE]]), NOW).map(
        ({ id }) => id,
      ),
    ).toEqual(['fresh']);
  });

  it('SPEC-049-01 — beaucoup de commandes : vingt dates par lecture, les plus anciennes d’abord', () => {
    const many = Array.from({ length: 30 }, (_, i) => order(`o${i}`, (10 + i) * MINUTE));
    const chosen = ordersToDate(many, new Map(), NOW);
    expect(chosen).toHaveLength(DATES_PER_READING);
    expect(chosen[0]!.id).toBe('o29');
    expect(chosen.at(-1)!.id).toBe('o10');
  });

  it('SPEC-049-01-SC05 — les administrateurs et le support, pas la finance', () => {
    const sees = (...roles: string[]) => seesDeliveryAlerts({ roles });
    expect([sees('admin'), sees('super_admin'), sees('support')]).toEqual([true, true, true]);
    expect([sees('finance'), sees('customer'), seesDeliveryAlerts(null)]).toEqual([
      false,
      false,
      false,
    ]);
    expect(sees('finance', 'support')).toBe(true);
  });
});

describe('SPEC-049-02 — livraison échouée', () => {
  const event = (deliveryId: string, orderId?: string, occurredAt = ago(MINUTE)) =>
    failedFrom('delivery.failed', { eventId: 'e', deliveryId, orderId, occurredAt });

  it('SPEC-049-02-SC01 — une alerte par livraison, la plus récente d’abord ; sans commande : ignorée', () => {
    let list = NO_FAILED;
    for (const delivery of [
      event('d1', 'o1', ago(9 * MINUTE)),
      event('d1', 'o1', ago(9 * MINUTE)),
      event('d2', 'o2', ago(MINUTE)),
      event('d3'),
    ]) {
      if (delivery) list = addFailed(list, delivery);
    }
    expect(list.waiting.map(({ deliveryId }) => deliveryId)).toEqual(['d2', 'd1']);
    expect(alertsOf({ failed: list.waiting }).map(({ key }) => key)).toEqual([
      'failed:d2',
      'failed:d1',
    ]);
  });

  it('SPEC-049-02 — les autres événements de la room ne lèvent rien', () => {
    expect(failedFrom('delivery.rejected', { deliveryId: 'd1', orderId: 'o1' })).toBeNull();
    expect(failedFrom('delivery.searching_no_courier', { deliveryId: 'd1' })).toBeNull();
    expect(failedFrom('delivery.failed', null)).toBeNull();
  });

  it('SPEC-049-02-SC02 — « Vu » enlève l’alerte ; le même événement ne la ramène pas', () => {
    const failed = event('d1', 'o1')!;
    const seen = markSeen(addFailed(NO_FAILED, failed), 'd1');
    expect(seen.waiting).toEqual([]);
    expect(addFailed(seen, failed)).toEqual(seen);
  });

  it('SPEC-049-02-SC03 — relue après un rechargement, sans rien de personnel ; un contenu illisible : une liste vide', () => {
    const list = addFailed(NO_FAILED, event('d1', 'o1')!);
    const kept = JSON.stringify(list);
    expect(readFailed(kept)).toEqual(list);
    expect(Object.keys(list.waiting[0]!).sort()).toEqual(['at', 'deliveryId', 'orderId']);
    for (const raw of [null, '', '{', 'null', '[]', '{"waiting":[{"deliveryId":"d1"},null]}']) {
      expect(readFailed(raw)).toEqual(NO_FAILED);
    }
    expect(failedKey('u1')).not.toBe(failedKey('u2'));
  });

  it('SPEC-049-02 R3 — sans la commande lue : « Une commande » ; lue : son numéro et le motif', () => {
    const failed = [failure('d1', MINUTE)];
    const [unread] = alertsOf({ failed });
    expect(alertSentence(unread!, NOW)).toBe('Une commande : livraison échouée');
    const [read] = alertsOf({
      failed,
      details: new Map([['d1', { order: order('a'), reason: 'Client absent' }]]),
    });
    expect(alertSentence(read!, NOW)).toBe('Commande DJF-A : livraison échouée');
    expect(read!.reason).toBe('Client absent');
    expect(read!.key).toBe(unread!.key); // the same alert: it does not ring twice
  });
});

describe('SPEC-049-03 — la barre, la liste, le son', () => {
  const ready = [order('a')];
  const readySince = new Map([['a', NOW - 7 * MINUTE]]);
  const details = new Map([['d1', { order: order('b'), reason: null }]]);

  it('SPEC-049-03-SC01 — une alerte : sa phrase ; deux : le nombre, puis la plus récente', () => {
    expect(barWords([], NOW)).toBeNull();
    expect(barWords(alertsOf({ ready, readySince }), NOW)).toEqual({
      count: null,
      latest: 'Commande DJF-A : pas de livreur depuis 7 min',
    });
    // raised at its fifth minute (2 min ago); the failure, 1 min ago, comes first
    const both = alertsOf({ ready, readySince, failed: [failure('d1', MINUTE)], details });
    expect(barWords(both, NOW)).toEqual({
      count: '2 livraisons à traiter',
      latest: 'Commande DJF-B : livraison échouée',
    });
    expect(both.map(({ kind }) => kind)).toEqual(['failed', 'no-courier']);
    // a failure older than that fifth minute comes after
    const older = alertsOf({ ready, readySince, failed: [failure('d1', 3 * MINUTE)], details });
    expect(older.map(({ kind }) => kind)).toEqual(['no-courier', 'failed']);
  });

  it('SPEC-049-03 R3 — « depuis 7 min », « à 14:29 », « le 26 déc., 14:30 » ; l’annonce sans les minutes', () => {
    const [waiting] = alertsOf({ ready, readySince });
    expect(alertWhen(waiting!, NOW)).toBe('depuis 7 min');
    expect(alertAnnouncement(waiting!)).toBe('Commande DJF-A : pas de livreur');
    const [today] = alertsOf({ failed: [failure('d1', MINUTE)] });
    expect(alertWhen(today!, NOW)).toBe('à 14:29');
    const [yesterday] = alertsOf({ failed: [failure('d1', 24 * 60 * MINUTE)] });
    expect(alertWhen(yesterday!, NOW)).toBe('le 26 déc., 14:30');
  });

  it('SPEC-049-03-SC03 — rien de nouveau à l’ouverture ; deux ensemble ; puis plus rien', () => {
    const first = alertsOf({ ready, readySince });
    expect(newAlerts(null, first)).toEqual([]);
    const known = new Set(first.map(({ key }) => key));
    const later = alertsOf({
      ready,
      readySince,
      failed: [failure('d1', MINUTE), failure('d2', 0)],
    });
    expect(newAlerts(known, later).map(({ key }) => key)).toEqual(['failed:d2', 'failed:d1']);
    expect(newAlerts(new Set(later.map(({ key }) => key)), later)).toEqual([]);
  });
});
