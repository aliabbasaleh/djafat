import {
  ApiClientError,
  EMAIL_TAKEN_MESSAGE,
  accountErrorMessage,
  codeCheckError,
  phoneForField,
  signupFieldErrors,
  type CourierField,
  type CourierSignupFields,
  type FieldErrors,
  type MeProfile,
} from '@djafat/sdk';

/**
 * FEAT-046 (SPEC-046-02): « Devenir livreur avec ce compte » — what an account that signed in
 * without the courier role is asked, in which order, and what each answer of the server leads
 * to. No UI and no storage: the screen holds the session (`held-session.ts`) and calls these.
 */

export const BECOME_TITLE = 'Devenir livreur avec ce compte';
export const NOT_YET_COURIER = 'Ce compte n’est pas encore livreur.';
export const EMAIL_STEP_TITLE = 'Votre adresse e-mail';
export const EMAIL_STEP_LINE = 'DJAFAT vous écrit à cette adresse pour votre dossier.';
/** « Erreurs »: the held session refused by the server (expired, closed elsewhere). */
export const SESSION_EXPIRED_MESSAGE = 'Votre session a expiré : connectez-vous de nouveau.';
/** « Erreurs »: the role given, but the session could not be renewed for it. */
export const COURIER_RELOGIN_MESSAGE =
  'Votre compte est livreur : connectez-vous de nouveau pour continuer.';
const BECOME_FALLBACK = 'La demande n’a pas pu être envoyée.';

/** The steps of the screen: the address and its code when needed, then « Votre activité ». */
export type BecomeStep = 'email' | 'email-code' | 'activity';

/** R1: the account named — its name, else its number as written in Chad, else its address. */
export function accountName(me: Pick<MeProfile, 'fullName' | 'phone' | 'email'>): string {
  const name = me.fullName?.trim();
  if (name) return name;
  if (me.phone) return phoneForField(me.phone);
  return me.email ?? '';
}

/** R2: the address first when the account has none confirmed (an account made by a phone code). */
export function firstBecomeStep(me: Pick<MeProfile, 'email' | 'emailVerified'>): BecomeStep {
  return me.email && me.emailVerified ? 'activity' : 'email';
}

/**
 * R2: what the address step asks — the name when the account has none, the current password
 * when it has one (the server asks for it then, FEAT-046-Q10) — and the address already
 * written: the one waiting for its code, if any.
 */
export function emailStepFields(
  me: Pick<MeProfile, 'fullName' | 'email' | 'emailVerified' | 'hasPassword'>,
): { readonly askName: boolean; readonly askCurrentPassword: boolean; readonly email: string } {
  return {
    askName: !me.fullName?.trim(),
    askCurrentPassword: me.hasPassword,
    email: me.email && !me.emailVerified ? me.email : '',
  };
}

/**
 * R8, SC09: where « Retour » goes — « Votre activité » back to the address when it was asked,
 * the code back to the address; at the first step, « Annuler » (R5).
 */
export function becomeBack(step: BecomeStep, emailAsked: boolean): BecomeStep | 'cancel' {
  if (step === 'email-code') return 'email';
  if (step === 'activity' && emailAsked) return 'email';
  return 'cancel';
}

/**
 * SC07 and « Erreurs » (FEAT-046-Q35): where a refused address code is said. The server sends
 * the code even to an address another account holds, and refuses that address only once its
 * code is typed (`POST /me/email/verify`, 409 `EMAIL_ALREADY_USED`): back to the address, the
 * profile's words under it (SPEC-044-05 R3). A wrong or spent code goes under the six boxes; the
 * network, a limit or the server's trouble at the top (`codeCheckError`).
 */
export function emailCodeRefusal(err: unknown): {
  readonly takenAddress: string | null;
  readonly underCode: string | null;
  readonly general: string | null;
} {
  if (err instanceof ApiClientError && err.code === 'EMAIL_ALREADY_USED') {
    return { takenAddress: EMAIL_TAKEN_MESSAGE, underCode: null, general: null };
  }
  return { takenAddress: null, ...codeCheckError(err) };
}

/** What « Devenir livreur » ended in. */
export type BecomeOutcome =
  /** R4: a courier now — the renewed tokens carry the role, the account as the server gave it. */
  | {
      readonly kind: 'courier';
      readonly user: MeProfile;
      readonly tokens: { readonly access: string; readonly refresh: string };
    }
  /** « Erreurs »: the role given, the session not renewed (network) — sign in again. */
  | { readonly kind: 'relogin' }
  /**
   * « Erreurs »: the held session refused by the server, its renewal too (expired, closed
   * elsewhere) — back to the sign-in form, `SESSION_EXPIRED_MESSAGE`.
   */
  | { readonly kind: 'expired' }
  /** SC05: the team removed the role — the server's words, and only « Annuler ». */
  | { readonly kind: 'revoked'; readonly message: string }
  /** « Erreurs »: the address is no longer confirmed — back to its step, with the words. */
  | { readonly kind: 'email'; readonly message: string }
  /** A refusal: under its field (age, neighbourhood), or at the top in its real cause. */
  | {
      readonly kind: 'refused';
      readonly fields: FieldErrors<CourierField>;
      readonly general: string | null;
    };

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

/**
 * R3, R4, SC05, SC06 and « Erreurs »: `POST /me/roles/courier`, then one renewal so that the
 * session carries the role. `ROLE_ALREADY_HELD` (an earlier sending whose answer was lost, or a
 * role the team removed) is never read from its words: the session is renewed and the account
 * read again — a courier goes on, otherwise the server's words stay with « Annuler » alone; the
 * session refused meanwhile, it has expired. A network failure or another error of the calls is
 * thrown: the screen says it at the top.
 */
export async function becomeCourier(
  calls: BecomeCalls,
  fields: CourierSignupFields,
): Promise<BecomeOutcome> {
  let user: MeProfile;
  try {
    user = await calls.becomeCourier(fields);
  } catch (err) {
    if (!(err instanceof ApiClientError)) throw err;
    if (err.code === 'NETWORK') throw err;
    if (err.code === 'EMAIL_NOT_VERIFIED') {
      return { kind: 'email', message: accountErrorMessage(err, BECOME_FALLBACK) };
    }
    if (err.code !== 'ROLE_ALREADY_HELD') {
      const mapped = signupFieldErrors(err, BECOME_FALLBACK);
      const own: FieldErrors<CourierField> = {};
      for (const field of COURIER_FIELDS) {
        const message = mapped.fields[field];
        if (message) own[field] = message;
      }
      return Object.keys(own).length > 0
        ? { kind: 'refused', fields: own, general: null }
        : { kind: 'refused', fields: {}, general: mapped.general ?? BECOME_FALLBACK };
    }
    const tokens = await calls.renew();
    let me: MeProfile;
    try {
      me = await calls.me();
    } catch (readErr) {
      // A renewal the server refused drops the held tokens (`held-session.ts`): the account is
      // then read without one, and 401 says the session is over. A network cut is thrown.
      if (readErr instanceof ApiClientError && readErr.status === 401) return { kind: 'expired' };
      throw readErr;
    }
    if (!me.roles.includes('courier')) {
      return { kind: 'revoked', message: accountErrorMessage(err, BECOME_FALLBACK) };
    }
    return tokens ? { kind: 'courier', user: me, tokens } : { kind: 'relogin' };
  }
  // R4: nothing is stored without the role — an answer that does not carry it is not taken for one.
  if (!user.roles.includes('courier')) {
    return { kind: 'refused', fields: {}, general: BECOME_FALLBACK };
  }
  const tokens = await calls.renew();
  return tokens ? { kind: 'courier', user, tokens } : { kind: 'relogin' };
}
