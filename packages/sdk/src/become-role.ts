import {
  EMAIL_TAKEN_MESSAGE,
  accountErrorMessage,
  codeCheckError,
  phoneForField,
  signupFieldErrors,
  type FieldErrors,
  type SignupField,
} from './account-form.js';
import type { MeProfile } from './auth.js';
import { ApiClientError } from './http.js';

/**
 * FEAT-046 (SPEC-046-02), shared since FEAT-048 (SPEC-048-02 R8): what an account that signed in
 * without the app's role is asked, in which order, and what each answer of the server leads to —
 * « Devenir livreur avec ce compte » in the courier app, « Inscrire mon restaurant avec ce compte »
 * in the restaurant console. No UI and no storage: the screen holds the session
 * (`held-session.ts`) and calls these with its own words.
 */

export const EMAIL_STEP_TITLE = 'Votre adresse e-mail';
export const EMAIL_STEP_LINE = 'DJAFAT vous écrit à cette adresse pour votre dossier.';
/** « Erreurs »: the held session refused by the server (expired, closed elsewhere). */
export const SESSION_EXPIRED_MESSAGE = 'Votre session a expiré : connectez-vous de nouveau.';

/** The steps of the screen: the address and its code when needed, then what the role asks. */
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
 * R8, SC09: where « Retour » goes — the role's fields back to the address when it was asked,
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

/** What asking for the role ended in. */
export type BecomeRoleOutcome<Field extends SignupField> =
  /** R4: the role held — the renewed tokens carry it, the account as the server gave it. */
  | {
      readonly kind: 'granted';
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
  /** SPEC-046-02-SC05: the team removed the role — the server's words, and only « Annuler ». */
  | { readonly kind: 'revoked'; readonly message: string }
  /** « Erreurs »: the address is no longer confirmed — back to its step, with the words. */
  | { readonly kind: 'email'; readonly message: string }
  /** A refusal: under its field, or at the top in its real cause. */
  | {
      readonly kind: 'refused';
      readonly fields: FieldErrors<Field>;
      readonly general: string | null;
    };

/** The calls made with the held session. */
export interface BecomeRoleCalls<Input> {
  /** `POST /me/roles/*`. */
  become(input: Input): Promise<MeProfile>;
  me(): Promise<MeProfile>;
  /** Renews the held session once; the new tokens, or null when it cannot. */
  renew(): Promise<{ readonly access: string; readonly refresh: string } | null>;
}

/**
 * SPEC-046-02 R3, R4, SC05, SC06 and « Erreurs »: `POST /me/roles/*`, then one renewal so that the
 * session carries the role. `ROLE_ALREADY_HELD` (an earlier sending whose answer was lost, or a
 * role the team removed) is never read from its words: the session is renewed and the account
 * read again — an account that has the role goes on, otherwise the server's words stay with
 * « Annuler » alone; the session refused meanwhile, it has expired. A network failure or another
 * error of the calls is thrown: the screen says it at the top.
 */
export async function becomeRole<Field extends SignupField, Input>(
  calls: BecomeRoleCalls<Input>,
  input: Input,
  role: {
    /** The app's own role check. */
    readonly hasRole: (user: MeProfile) => boolean;
    /** The fields of the app's form: a refusal of any other goes at the top. */
    readonly fields: readonly Field[];
    readonly fallback: string;
  },
): Promise<BecomeRoleOutcome<Field>> {
  let user: MeProfile;
  try {
    user = await calls.become(input);
  } catch (err) {
    if (!(err instanceof ApiClientError)) throw err;
    if (err.code === 'NETWORK') throw err;
    if (err.code === 'EMAIL_NOT_VERIFIED') {
      return { kind: 'email', message: accountErrorMessage(err, role.fallback) };
    }
    if (err.code !== 'ROLE_ALREADY_HELD') {
      const mapped = signupFieldErrors(err, role.fallback);
      const own: FieldErrors<Field> = {};
      for (const field of role.fields) {
        const message = mapped.fields[field];
        if (message) own[field] = message;
      }
      return Object.keys(own).length > 0
        ? { kind: 'refused', fields: own, general: null }
        : { kind: 'refused', fields: {}, general: mapped.general ?? role.fallback };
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
    if (!role.hasRole(me)) {
      return { kind: 'revoked', message: accountErrorMessage(err, role.fallback) };
    }
    return tokens ? { kind: 'granted', user: me, tokens } : { kind: 'relogin' };
  }
  // R4: nothing is stored without the role — an answer that does not carry it is not taken for one.
  if (!role.hasRole(user)) {
    return { kind: 'refused', fields: {}, general: role.fallback };
  }
  const tokens = await calls.renew();
  return tokens ? { kind: 'granted', user, tokens } : { kind: 'relogin' };
}
