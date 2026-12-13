import { describe, expect, it } from 'vitest';
import { eventLine, eventsHeading, sinceWords } from './events';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-04: the stuck events).

const NOW = Date.UTC(2026, 11, 12, 19, 30);

describe('SPEC-034-04 — Événements bloqués', () => {
  it('SPEC-034-04-SC01 — « Commande passée », « commande 8f90fe57 », « 5 essais », l’erreur, « depuis 3 h »', () => {
    const line = eventLine(
      {
        id: 'e1',
        aggregate: 'order',
        aggregateId: '8f90fe57-1234-4abc-9def-000000000000',
        eventType: 'order.placed',
        attempts: 5,
        lastError: 'SMTP timeout',
        createdAt: '2026-12-12T16:30:00.000Z',
        nextAttemptAt: '2026-12-12T16:40:00.000Z',
      },
      NOW,
    );
    expect(line).toEqual({
      id: 'e1',
      type: 'Commande passée',
      code: 'order.placed',
      about: 'commande 8f90fe57',
      attempts: '5 essais',
      error: 'SMTP timeout',
      since: 'depuis 3 h',
    });
    // an unknown type: its code; one try; no error recorded
    const odd = eventLine(
      {
        id: 'e2',
        aggregate: 'thing',
        aggregateId: 'abcdef0123',
        eventType: 'thing.happened',
        attempts: 1,
        lastError: null,
        createdAt: '2026-12-12T19:18:00.000Z',
        nextAttemptAt: '2026-12-12T19:20:00.000Z',
      },
      NOW,
    );
    expect([odd.type, odd.about, odd.attempts, odd.error, odd.since]).toEqual([
      'thing.happened',
      'thing abcdef01',
      '1 essai',
      'Aucune erreur enregistrée',
      'depuis 12 min',
    ]);
    expect(sinceWords('2026-12-10T19:30:00.000Z', NOW)).toBe('depuis 2 j');
    // the types the server writes have their words (`apps/api/src`, 2026-12-13)
    const stuck = (eventType: string) => ({
      id: 'e3',
      aggregate: 'order',
      aggregateId: '8f90fe57-1234-4abc-9def-000000000000',
      eventType,
      attempts: 10,
      lastError: 'SMTP timeout',
      createdAt: '2026-12-12T19:00:00.000Z',
      nextAttemptAt: '2026-12-12T19:35:00.000Z',
    });
    expect(
      ['order.awaiting_payment', 'payment.refunded', 'delivery.cancelled'].map(
        (eventType) => eventLine(stuck(eventType), NOW).type,
      ),
    ).toEqual(['Commande en attente de paiement', 'Paiement remboursé', 'Livraison annulée']);
    expect(eventsHeading(3)).toBe('3 événements bloqués');
    expect(eventsHeading(1)).toBe('1 événement bloqué');
  });

  it('SPEC-034-04-SC02 — aucun : « Aucun événement bloqué. »', () => {
    expect(eventsHeading(0)).toBe('Aucun événement bloqué.');
  });
});
