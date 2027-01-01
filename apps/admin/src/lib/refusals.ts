import { ApiClientError, refusalText, type OwnWords } from '@djafat/sdk';

/**
 * FEAT-051 (SPEC-051-06, audit FE-23): a refused action of the console, said in French. The server
 * answers the team in English for the accounts, the payouts, the second factor and the telephone
 * orders; some codes (`VALIDATION_ERROR`, `FORBIDDEN`) cover several refusals, told apart by the
 * server's own sentence. Everything else is the SDK's `refusalText`. Pure.
 */
const CONSOLE_WORDS: NonNullable<OwnWords['messages']> = [
  // Accounts and roles (`users.service.ts`).
  [
    /your own account/i,
    'Vous ne pouvez pas changer votre propre compte : demandez à un autre administrateur.',
  ],
  [/only a super_admin/i, 'Seul un super administrateur peut le faire.'],
  [
    /another restaurant|a different restaurant/i,
    'Ce compte a déjà un rôle dans un autre restaurant : retirez-le d’abord.',
  ],
  [/requires a restaurant scope/i, 'Choisissez un restaurant pour ce rôle.'],
  [/does not accept a restaurant scope/i, 'Ce rôle ne se donne pas pour un restaurant.'],
  [/unknown restaurant/i, 'Ce restaurant n’existe plus : rechargez la page.'],
  [/already has status/i, 'Ce compte est déjà dans cet état : rechargez la page.'],
  // Courier payouts (`courier-payouts.service.ts`).
  [/payout is already/i, 'Ce versement est déjà traité : rechargez la page.'],
  [/airtel fee/i, 'Les frais Airtel doivent être plus petits que le montant envoyé.'],
  // The second factor (`mfa.service.ts`).
  [/mfa is already enabled/i, 'La double authentification est déjà activée sur ce compte.'],
  [/no mfa enrollment/i, 'Cette activation n’est plus valable : recommencez-la.'],
  // An order taken by telephone (`phone-orders.service.ts`, `carts.service.ts`).
  [
    /is not enabled for this restaurant or city/i,
    'Cet opérateur n’est pas proposé pour ce restaurant : choisissez un autre paiement.',
  ],
  [
    /payment on delivery is not available/i,
    'Le paiement à la livraison n’est pas possible pour cette commande : proposez le mobile money.',
  ],
  [/^"(.+)" is no longer available/i, ([, dish]) => `${dish} n’est plus disponible : retirez-le.`],
  [
    /^"(.+)"'s options are no longer valid/i,
    ([, dish]) => `Les options de ${dish} ont changé : choisissez-les de nouveau.`,
  ],
  [
    /no mobile money payment to confirm/i,
    'Cette commande n’a pas de paiement mobile money à confirmer.',
  ],
];

/** What a refused action says; `codes`: the page's own words for a code. */
export function adminRefusal(err: unknown, fallback: string, codes?: OwnWords['codes']): string {
  return refusalText(err, fallback, { messages: CONSOLE_WORDS, ...(codes ? { codes } : {}) });
}

/** The same for a list that did not load: null when there is nothing better than the page's own words. */
export function readingRefusal(err: unknown): string | null {
  return err instanceof ApiClientError ? adminRefusal(err, '') || null : null;
}
