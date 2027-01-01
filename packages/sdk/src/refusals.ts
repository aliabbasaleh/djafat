import { ApiClientError, NETWORK_MESSAGE } from './http.js';

/**
 * FEAT-051 (SPEC-051-06, audit FE-20 and FE-23): what a refusal of the server says to a person, in
 * French. The server writes some of its messages in French (the applications, the
 * neighbourhoods…) and others in English, for developers (the orders, the payments, the roles):
 * the French ones are kept, the others are said from their code. Pure.
 */
type RefusalCode = ApiClientError['code'] | 'REFUND_INVALID_STATE';

/** The words of a code when the screen has none of its own. */
export const REFUSAL_TEXT: Readonly<Partial<Record<RefusalCode, string>>> = {
  NETWORK: NETWORK_MESSAGE,
  UNAUTHENTICATED: 'Votre session est terminée : reconnectez-vous.',
  FORBIDDEN: 'Votre compte n’a pas le droit de faire cette action.',
  ACCOUNT_INACTIVE: 'Ce compte n’est pas actif.',
  NOT_FOUND: 'Introuvable : la page n’est peut-être plus à jour. Rechargez-la.',
  RATE_LIMITED: 'Trop d’essais : attendez quelques minutes, puis réessayez.',
  VALIDATION_ERROR: 'Vérifiez les informations saisies.',
  IDEMPOTENCY_KEY_REUSED: 'Cette demande est déjà en cours : attendez un instant, puis rechargez.',
  INTERNAL: 'Le serveur a eu un problème : réessayez dans un instant.',
  STEP_UP_REQUIRED: 'Cette action demande votre code de double authentification.',
  MFA_INVALID: 'Code incorrect. Vérifiez l’heure de votre téléphone et réessayez.',
  MFA_REQUIRED: 'Activez d’abord la double authentification.',
  ORDER_INVALID_TRANSITION: 'La commande a changé entre-temps : rechargez la page.',
  ORDER_EXPIRED: 'Cette commande a expiré.',
  PAYMENT_INVALID_STATE: 'Ce paiement a changé entre-temps : rechargez la page.',
  PAYMENT_ALREADY_COMPLETED: 'Ce paiement est déjà terminé.',
  PAYMENT_METHOD_UNAVAILABLE: 'Ce moyen de paiement n’est pas disponible pour cette commande.',
  PAYMENT_PROVIDER_ERROR: 'L’opérateur n’a pas répondu : réessayez dans un instant.',
  PROVIDER_UNAVAILABLE: 'Cet opérateur n’est pas actif sur DJAFAT.',
  REFUND_EXCEEDS_PAYMENT: 'Le remboursement dépasse ce qu’il reste à rembourser.',
  REFUND_INVALID_STATE: 'Ce remboursement a déjà été traité : rechargez la page.',
  RECEIPT_ALREADY_RECORDED: 'Ce numéro de transaction est déjà enregistré pour cet opérateur.',
  COD_LIMIT:
    'Le paiement à la livraison n’est pas possible pour cette commande : proposez le mobile money.',
  RESTAURANT_CLOSED: 'Ce restaurant ne prend pas de commandes pour le moment.',
  CART_EMPTY: 'Le panier est vide.',
  CART_ITEM_UNAVAILABLE: 'Un des plats n’est plus disponible.',
  CART_ITEM_INVALID_OPTIONS: 'Les options d’un des plats ont changé : choisissez-les de nouveau.',
  COURIER_SUSPENDED: 'Ce livreur est suspendu.',
  COURIER_BUSY: 'Ce livreur a déjà une livraison en cours.',
  DELIVERY_INVALID_STATE: 'La livraison a changé entre-temps : rechargez la page.',
  DELIVERY_NOT_FOUND: 'Cette livraison n’existe plus.',
  FILE_TOO_LARGE: 'Ce fichier est trop lourd.',
  UNSUPPORTED_FILE: 'Ce type de fichier n’est pas accepté.',
  STORAGE_NOT_CONFIGURED: 'Le serveur ne garde pas encore les fichiers.',
  STORAGE_FULL: 'Le serveur n’a plus de place pour les fichiers.',
};

const FRENCH =
  /[àâçèêëîïôùûœ«»]|\b(?:le|la|les|un|une|de|des|du|ce|cet|cette|votre|vos|est|pas|aucune?|inconnue?|indisponible)\b/i;
const ENGLISH =
  /\b(?:the|is|are|was|not|must|cannot|no|of|this|that|already|requires?|only|invalid|unknown|too|failed|found|your|you|for|to|an?)\b/i;

/**
 * A message written for a person, in French. A name inside an English sentence (« Chez Fatimé is not
 * taking orders ») does not make it French: one English word is enough to leave it aside.
 */
export function isFrenchMessage(message: string): boolean {
  // « a » alone is French too (« a déjà été décidé »): only « an » and « a » before a word in
  // an otherwise English sentence count, and those sentences carry other English words.
  const withoutA = message.replace(/\ba\b/gi, ' ');
  return FRENCH.test(message) && !ENGLISH.test(withoutA);
}

/** What a screen can say better than the code alone. */
export interface OwnWords {
  /** By code: before everything else. */
  readonly codes?: Readonly<Partial<Record<RefusalCode, string>>>;
  /** By the server's own sentence, for the codes that cover several refusals; a function: with its words. */
  readonly messages?: ReadonlyArray<
    readonly [RegExp, string | ((found: RegExpExecArray) => string)]
  >;
}

/** What a refused request says, in French; `fallback` for an unknown failure. */
export function refusalText(err: unknown, fallback: string, own: OwnWords = {}): string {
  if (!(err instanceof ApiClientError)) return fallback;
  const code = err.code as RefusalCode;
  for (const [pattern, words] of own.messages ?? []) {
    const found = pattern.exec(err.message);
    if (found) return typeof words === 'string' ? words : words(found);
  }
  const words = own.codes?.[code];
  if (words) return words;
  if (isFrenchMessage(err.message)) return err.message;
  return REFUSAL_TEXT[code] ?? fallback;
}
