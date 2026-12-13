import { ApiClientError } from '@djafat/sdk';
import { formatMoney } from './format';

/**
 * Plan F-52: the server still answers some courier actions in English (`couriers.service.ts`
 * `setStatus`, `courier-payouts.service.ts` `request`). The app says them in French, from their
 * code; a message the server already writes in French is kept. Pure.
 */

const NETWORK = 'Connexion au serveur impossible : réessayez.';

/** « En ligne » / « Hors ligne » refused (`POST /couriers/me/status`). */
export function statusErrorMessage(err: unknown): string {
  if (!(err instanceof ApiClientError)) return NETWORK;
  switch (String(err.code)) {
    case 'COURIER_SUSPENDED':
      return 'Votre compte livreur est suspendu : appelez DJAFAT.';
    case 'DELIVERY_INVALID_STATE':
      return 'Terminez d’abord la livraison en cours pour passer hors ligne.';
    case 'COURIER_NOT_APPROVED':
      // Already French on the server: « Votre dossier n'est pas encore validé par DJAFAT. »
      return err.message || 'Votre dossier n’est pas encore validé par DJAFAT.';
    case 'NETWORK':
      return NETWORK;
    default:
      return 'Changement impossible pour le moment : réessayez.';
  }
}

const MIN_RE = /start at (\d+)\s*([A-Z]{3})\s*;\s*(-?\d+)\s*[A-Z]{3}/;

/** « Retirer maintenant » refused (`POST /couriers/me/payouts`). */
export function payoutErrorMessage(err: unknown): string {
  if (!(err instanceof ApiClientError)) return NETWORK;
  if (String(err.code) === 'PAYOUT_NOT_ALLOWED') {
    if (/already/i.test(err.message)) return 'Un retrait est déjà en préparation.';
    const m = MIN_RE.exec(err.message);
    if (m) {
      const [, min, currency, available] = m as unknown as [string, string, string, string];
      return `Les retraits commencent à ${formatMoney({ minor: min, currency })} : vous pouvez retirer ${formatMoney({ minor: available, currency })} aujourd’hui.`;
    }
    return 'Retrait impossible pour le moment.';
  }
  if (String(err.code) === 'NETWORK') return NETWORK;
  return 'Retrait impossible pour le moment : réessayez.';
}
