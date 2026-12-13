import type { StuckEvent } from '@djafat/sdk';

/**
 * FEAT-034 (SPEC-034-04): the « Événements bloqués » page — what the system could not send after
 * several tries, in words. Pure: the page reads and draws. Read only: nothing is repaired from here.
 */

/**
 * R3: the words of the event types the server writes to its outbox today (`apps/api/src`, read on
 * 2026-12-13); any other type shows its code (FEAT-034-Q18).
 */
const EVENT_WORDS: Readonly<Record<string, string>> = {
  'order.awaiting_payment': 'Commande en attente de paiement',
  'order.placed': 'Commande passée',
  'order.confirmed': 'Commande acceptée',
  'order.preparing': 'Commande en préparation',
  'order.ready': 'Commande prête',
  'order.courier_assigned': 'Livreur trouvé',
  'order.picked_up': 'Commande récupérée',
  'order.on_the_way': 'Commande en route',
  'order.delivered': 'Commande livrée',
  'order.cancelled': 'Commande annulée',
  'order.expired': 'Commande expirée',
  'order.updated': 'Commande modifiée',
  'payment.created': 'Paiement créé',
  'payment.succeeded': 'Paiement reçu',
  'payment.failed': 'Paiement refusé',
  'payment.cancelled': 'Paiement annulé',
  'payment.expired': 'Paiement expiré',
  'payment.refunded': 'Paiement remboursé',
  'payment.on_delivery': 'Paiement à la livraison',
  'payment.needs_review': 'Paiement à vérifier',
  'payment.updated': 'Paiement modifié',
  'delivery.created': 'Livraison créée',
  'delivery.searching_courier': 'Recherche d’un livreur',
  'delivery.searching_no_courier': 'Aucun livreur trouvé',
  'delivery.assigned': 'Course proposée',
  'delivery.accepted': 'Course acceptée',
  'delivery.rejected': 'Course refusée',
  'delivery.pickup_in_progress': 'Récupération en cours',
  'delivery.picked_up': 'Commande récupérée',
  'delivery.on_the_way': 'Livraison en route',
  'delivery.delivered': 'Livraison faite',
  'delivery.failed': 'Livraison en échec',
  'delivery.cancelled': 'Livraison annulée',
  'delivery.code_issued': 'Code de livraison envoyé',
  'delivery.dropoff_fix': 'Adresse de livraison corrigée',
  'settlement.reconciled': 'Règlement rapproché',
  'settlement.discrepancy': 'Écart de règlement',
  'courier.status_changed': 'État du livreur changé',
  'courier.location_updated': 'Position du livreur',
};

const AGGREGATE_WORDS: Readonly<Record<string, string>> = {
  order: 'commande',
  payment: 'paiement',
  delivery: 'livraison',
  settlement: 'règlement',
  refund: 'remboursement',
  user: 'compte',
  restaurant: 'restaurant',
  courier: 'livreur',
  payout: 'versement',
};

/** R3: « depuis 3 h », « depuis 12 min », « depuis 2 j ». */
export function sinceWords(iso: string, nowMs: number): string {
  const minutes = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `depuis ${Math.max(1, minutes)} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `depuis ${hours} h`;
  return `depuis ${Math.floor(hours / 24)} j`;
}

export interface EventLine {
  readonly id: string;
  /** « Commande passée », else the code. */
  readonly type: string;
  /** The code, shown small beside known words. */
  readonly code: string;
  /** « commande 8f90fe57 ». */
  readonly about: string;
  /** « 5 essais ». */
  readonly attempts: string;
  readonly error: string;
  readonly since: string;
}

export function eventLine(event: StuckEvent, nowMs: number): EventLine {
  return {
    id: event.id,
    type: EVENT_WORDS[event.eventType] ?? event.eventType,
    code: event.eventType,
    about: `${AGGREGATE_WORDS[event.aggregate] ?? event.aggregate} ${event.aggregateId.slice(0, 8)}`,
    attempts: `${event.attempts} essai${event.attempts > 1 ? 's' : ''}`,
    error: event.lastError?.trim() || 'Aucune erreur enregistrée',
    since: sinceWords(event.createdAt, nowMs),
  };
}

/** R2, R4: the head of the page. */
export function eventsHeading(total: number): string {
  if (total === 0) return 'Aucun événement bloqué.';
  return `${total} événement${total > 1 ? 's' : ''} bloqué${total > 1 ? 's' : ''}`;
}
