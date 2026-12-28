/**
 * FEAT-034 (SPEC-034-05 R2): the words the console shows for the server's codes — never the code
 * alone, except a ledger account's, written small beside its name (FEAT-034-Q19). A code the
 * server adds later shows as it is rather than nothing.
 */

type Words = Readonly<Record<string, string>>;

/** A code's words, or the code itself when they are not known yet. */
export function wordsOf(words: Words, code: string): string {
  return words[code] ?? code;
}

export const ACCOUNT_STATUS: Words = {
  pending: 'En attente',
  active: 'Actif',
  suspended: 'Suspendu',
  blocked: 'Bloqué',
  deleted: 'Supprimé',
};

/** The account state's colour in a list: active green, suspended orange, blocked red. */
export const ACCOUNT_TONE: Readonly<Record<string, 'success' | 'warning' | 'danger' | 'neutral'>> =
  {
    active: 'success',
    suspended: 'warning',
    blocked: 'danger',
  };

export const COURIER_STATUS: Words = {
  online: 'En ligne',
  offline: 'Hors ligne',
  busy: 'En course',
  suspended: 'Suspendu',
};

/** The restaurant console's own words (FEAT-032). */
export const RESTAURANT_STATUS: Words = {
  draft: 'Brouillon',
  pending_review: 'En vérification',
  active: 'Ouvert',
  paused: 'En pause',
  suspended: 'Suspendu',
  closed: 'Fermé',
};

export const PAYOUT_STATUS: Words = {
  requested: 'En préparation',
  sent: 'Envoyé',
  cancelled: 'Annulé',
};

export const REFUND_STATUS: Words = {
  pending: 'À envoyer',
  processing: 'En cours',
  failed: 'Refusé par l’opérateur',
  succeeded: 'Envoyé',
  completed: 'Envoyé',
};

/** A provider's settlement against the ledger (`settlements.service.ts`). */
export const SETTLEMENT_STATUS: Words = {
  pending: 'En attente',
  reconciled: 'Rapproché',
  discrepancy: 'Écart à vérifier',
};

export const PAYMENT_PROVIDER: Words = {
  cash: 'Espèces',
  airtel_money: 'Airtel Money',
  tigo_cash: 'Tigo Cash',
  moov_money: 'Moov Money',
  mock: 'Paiement d’essai',
};

/** The ledger's accounts (`apps/api/prisma/reference-data.ts`): a name, the code beside it. */
export const LEDGER_ACCOUNT: Words = {
  DJAFAT_BANK: 'Banque DJAFAT',
  DJAFAT_REVENUE: 'Revenus DJAFAT',
  PSP_FEE_EXPENSE: 'Frais des opérateurs de paiement',
  PROMO_EXPENSE: 'Promotions',
  PSP_CLEARING: 'À recevoir des opérateurs de paiement',
  REFUNDS_PAYABLE: 'Remboursements dus',
  CUSTOMER_CLEARING: 'Paiements des clients en cours',
  COURIER_FEE_POOL: 'Frais de livraison en réserve',
};

/**
 * SPEC-034-05 R3: a courier shown by their name and number; unreadable, « Livreur » and the
 * start of their identifier.
 */
export function courierName(
  userId: string,
  person: { readonly fullName: string | null; readonly phone: string } | null,
): { readonly name: string; readonly phone: string | null } {
  if (!person) return { name: `Livreur ${userId.slice(0, 8)}`, phone: null };
  return { name: person.fullName?.trim() || 'Livreur', phone: person.phone };
}
