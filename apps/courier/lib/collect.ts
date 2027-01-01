import type { Delivery } from '@djafat/sdk';
import { formatMoney } from './format';

/**
 * FEAT-051 (SPEC-051-01, plan F-53): the money at the customer's door, as the server says it
 * (`docs/08-architecture-paiement.md` §8.14) — never computed here. Four answers, and « rien à
 * encaisser » only when the server says why: a `null` amount alone never means « paid ». Pure.
 */
export interface Collect {
  readonly kind: 'cash' | 'declared' | 'paid' | 'unknown';
  readonly title: string;
  /** « 7 500 FCFA » for the cash to take; null otherwise. */
  readonly amount: string | null;
  readonly note: string;
  /** « Appeler DJAFAT » under it: something the courier cannot settle alone. */
  readonly callDjafat: boolean;
}

/** R3: how often the delivery screen reads the delivery again (a transfer announced at the door). */
export const COLLECT_REFRESH_MS = 20_000;
/** R3: once, this long after opening, while the money is not known yet. */
export const COLLECT_FIRST_RETRY_MS = 3_000;

/** `beforePickup`: still at steps 1–2, where the money is only announced. */
export function collectOf(
  delivery: Pick<Delivery, 'context'>,
  beforePickup: boolean,
): Collect | null {
  const context = delivery.context;
  if (context?.amountToCollect) {
    return {
      kind: 'cash',
      title: beforePickup ? 'À encaisser chez le client' : 'À encaisser en espèces',
      amount: formatMoney(context.amountToCollect),
      note: beforePickup
        ? 'Le client paie à la livraison : prévoyez de la monnaie.'
        : 'Prenez l’argent avant de donner la commande.',
      callDjafat: false,
    };
  }
  if (context?.doorTransferDeclared) {
    return {
      kind: 'declared',
      title: 'Paiement par transfert annoncé',
      amount: null,
      note: 'Le client dit avoir payé par mobile money et DJAFAT le vérifie : n’encaissez pas d’espèces. Un doute ? Appelez DJAFAT avant de donner la commande.',
      callDjafat: true,
    };
  }
  if (context?.courierFeeInPool) {
    return {
      kind: 'paid',
      title: 'Déjà payé',
      amount: null,
      note: 'N’encaissez rien chez le client.',
      callDjafat: false,
    };
  }
  // Neither an amount, nor paid, nor announced: the order has not followed yet (a moment after the
  // acceptance). Before the pickup it is not worth a word; at the door it must never read as paid.
  if (beforePickup) return null;
  return {
    kind: 'unknown',
    title: 'Montant à vérifier',
    amount: null,
    note: 'Le montant à encaisser n’est pas arrivé. Appelez DJAFAT avant de donner la commande.',
    callDjafat: true,
  };
}
