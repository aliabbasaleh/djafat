import type { DeliveryStatus } from '@djafat/sdk';

/**
 * FEAT-033 (SPEC-033-05): « Signaler un problème » — reasons to touch, « Autre » with a text, the
 * messages of FEAT-029's rule. Pure: the sheet draws it, the screen sends the reason.
 *
 * The server takes a failure only once the pickup has begun (`packages/core` delivery state
 * machine: `failed` from `pickup_in_progress`, `picked_up`, `on_the_way`; and no route sets
 * `pickup_in_progress` on its own — `POST /deliveries/:id/pickup` makes both hops). Before the
 * pickup, the sheet says so and offers to call the restaurant (R1, FEAT-033-Q28).
 */

export const PROBLEM_REASONS = ['Client injoignable', 'Adresse introuvable', 'Autre'] as const;

export type ProblemReason = (typeof PROBLEM_REASONS)[number];

/** The server takes 1 to 500 characters (`delivery-action.schema.ts`). */
export const REASON_MAX = 500;

const FAILURE_FROM: readonly DeliveryStatus[] = ['pickup_in_progress', 'picked_up', 'on_the_way'];

/** R1: whether the server accepts a failure report for a delivery in this status. */
export function canDeclareFailure(status: DeliveryStatus): boolean {
  return FAILURE_FROM.includes(status);
}

/** R1: what the sheet says before the pickup. */
export const BEFORE_PICKUP_PROBLEM =
  "Avant la récupération, une livraison ne peut pas être déclarée en échec. Appelez le restaurant : si la commande ne peut pas être faite, DJAFAT l'annule.";

/** R2, R4: the reason to send, or why it cannot be sent yet. */
export function problemReason(
  choice: ProblemReason | null,
  other: string,
): { readonly reason: string } | { readonly error: string } {
  if (choice === null) return { error: 'Choisissez une raison.' };
  if (choice !== 'Autre') return { reason: choice };
  const text = other.trim();
  if (text.length === 0) return { error: 'Précisez la raison.' };
  if (text.length > REASON_MAX) return { error: `${REASON_MAX} caractères au plus.` };
  return { reason: text };
}
