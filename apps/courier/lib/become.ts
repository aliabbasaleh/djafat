import {
  becomeRole,
  type BecomeRoleOutcome,
  type CourierField,
  type CourierSignupFields,
  type MeProfile,
} from '@djafat/sdk';

/**
 * FEAT-046 (SPEC-046-02): « Devenir livreur avec ce compte » — the courier's words and role over
 * the SDK's shared steps (`become-role.ts`, FEAT-048 SPEC-048-02 R8: the restaurant console's too).
 */
export {
  EMAIL_STEP_LINE,
  EMAIL_STEP_TITLE,
  SESSION_EXPIRED_MESSAGE,
  accountName,
  becomeBack,
  emailCodeRefusal,
  emailStepFields,
  firstBecomeStep,
  type BecomeStep,
} from '@djafat/sdk';

export const BECOME_TITLE = 'Devenir livreur avec ce compte';
export const NOT_YET_COURIER = 'Ce compte n’est pas encore livreur.';
/** « Erreurs »: the role given, but the session could not be renewed for it. */
export const COURIER_RELOGIN_MESSAGE =
  'Votre compte est livreur : connectez-vous de nouveau pour continuer.';
const BECOME_FALLBACK = 'La demande n’a pas pu être envoyée.';

type Outcome = BecomeRoleOutcome<CourierField>;
/** What « Devenir livreur » ended in: `courier` when the account is one now (R4). */
export type BecomeOutcome =
  | (Omit<Extract<Outcome, { kind: 'granted' }>, 'kind'> & { readonly kind: 'courier' })
  | Exclude<Outcome, { kind: 'granted' }>;

/** The calls « Devenir livreur » makes with the held session. */
export interface BecomeCalls {
  becomeCourier(fields: CourierSignupFields): Promise<MeProfile>;
  me(): Promise<MeProfile>;
  /** Renews the held session once; the new tokens, or null when it cannot. */
  renew(): Promise<{ readonly access: string; readonly refresh: string } | null>;
}

const COURIER_FIELDS: readonly CourierField[] = [
  'vehicle',
  'neighbourhood',
  'neighbourhoodOther',
  'birthDate',
  'acceptTerms',
];

/** R3, R4, SC05, SC06 and « Erreurs »: `POST /me/roles/courier`, as `becomeRole` reads its answers. */
export async function becomeCourier(
  calls: BecomeCalls,
  fields: CourierSignupFields,
): Promise<BecomeOutcome> {
  const outcome = await becomeRole<CourierField, CourierSignupFields>(
    {
      become: (input) => calls.becomeCourier(input),
      me: () => calls.me(),
      renew: () => calls.renew(),
    },
    fields,
    {
      hasRole: (user) => user.roles.includes('courier'),
      fields: COURIER_FIELDS,
      fallback: BECOME_FALLBACK,
    },
  );
  return outcome.kind === 'granted' ? { ...outcome, kind: 'courier' } : outcome;
}
