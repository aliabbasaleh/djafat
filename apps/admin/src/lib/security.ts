import { ApiClientError, accountErrorMessage } from '@djafat/sdk';
import { hasAdminAccess, isFinance, isFullAdmin, type StoredAdminUser } from './auth-storage';

/**
 * FEAT-047 (SPEC-047-03, F-36): « Sécurité » for the whole team — « Vos sessions »
 * (close every session of the account) for everyone, the second factor for the
 * roles the API enrolls (administrators and finance). The page only draws what
 * this module decides; the API checks every route anyway.
 */

/** The two parts of the page a person sees (R1, R6). */
export interface SecurityParts {
  readonly sessions: boolean;
  readonly mfa: boolean;
}

/** R1: the support has « Vos sessions » only — its MFA status is never read (the route answers 403). */
export function securityParts(user: Pick<StoredAdminUser, 'roles'> | null): SecurityParts {
  return { sessions: hasAdminAccess(user), mfa: isFullAdmin(user) || isFinance(user) };
}

/** The words of the page and of its two windows (R2 to R9), with the console's typographic apostrophe. */
export const SECURITY_TEXTS = {
  sessionsHeading: 'Vos sessions',
  sessionsIntro:
    'Un ordinateur ou un téléphone perdu ? Fermez toutes les sessions de votre compte.',
  sessionsButton: 'Se déconnecter de tous les appareils',
  sessionsTitle: 'Se déconnecter de tous les appareils ?',
  sessionsBody:
    'Toutes les sessions de votre compte se ferment, partout où il est connecté, celle-ci comprise. Un appareil déjà ouvert peut garder l’accès jusqu’à 15 minutes, puis doit se reconnecter.',
  sessionsConfirm: 'Se déconnecter partout',
  sessionsNetwork:
    'Connexion au serveur impossible : rien n’a changé, vos sessions restent ouvertes. Réessayez.',
  sessionsServer:
    'Le serveur n’a pas pu fermer vos sessions : rien n’a changé, vos sessions restent ouvertes. Réessayez.',
  signedOutEverywhere: 'Vous êtes déconnecté de tous les appareils.',
  disableIntro:
    'Pour changer de téléphone, désactivez-la avec l’ancien, puis activez-la avec le nouveau.',
  disableButton: 'Désactiver la double authentification',
  disableTitle: 'Désactiver la double authentification ?',
  disableBody:
    'Tant qu’elle est désactivée, les rôles, la suspension d’un compte, les remboursements et l’annulation d’une commande sont refusés, au plus tard 10 minutes après ce code.',
  disableConfirm: 'Désactiver',
  disabled: 'Double authentification désactivée. Activez-la avec votre nouveau téléphone.',
  invalidCode: 'Code incorrect. Vérifiez l’heure de votre téléphone et réessayez.',
  rateLimited: 'Trop d’essais. Attendez quelques minutes avant de réessayer.',
  disableFailed:
    'La désactivation n’a pas abouti : la double authentification reste activée. Réessayez.',
} as const;

/** R4: where the console goes once every session is closed — the sign-in, with its notice. */
export const SIGNED_OUT_EVERYWHERE_HREF = '/login?raison=tous-les-appareils';

/** R4: the notice the sign-in shows when it was opened by « Se déconnecter partout ». */
export function loginNotice(search: string): string | null {
  return new URLSearchParams(search).get('raison') === 'tous-les-appareils'
    ? SECURITY_TEXTS.signedOutEverywhere
    : null;
}

function isExpired(err: unknown): boolean {
  return err instanceof ApiClientError && err.status === 401;
}

export type SignOutEverywhereOutcome =
  | { readonly kind: 'signed-out' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'failed'; readonly message: string };

/**
 * R4, R5: `POST /auth/logout-all` once; answered, this browser's session is
 * cleared too (the device token stays). Unanswered or refused, nothing is
 * cleared and the window says why; a session already over (401 once the SDK
 * could not renew it) is cleared, as everywhere in the console.
 */
export async function signOutEverywhere(deps: {
  readonly logoutAll: () => Promise<unknown>;
  readonly clearSession: () => void;
}): Promise<SignOutEverywhereOutcome> {
  try {
    await deps.logoutAll();
  } catch (err) {
    if (isExpired(err)) {
      deps.clearSession();
      return { kind: 'expired' };
    }
    if (err instanceof ApiClientError && err.code === 'NETWORK') {
      return { kind: 'failed', message: SECURITY_TEXTS.sessionsNetwork };
    }
    return { kind: 'failed', message: accountErrorMessage(err, SECURITY_TEXTS.sessionsServer) };
  }
  deps.clearSession();
  return { kind: 'signed-out' };
}

export type DisableMfaOutcome =
  | { readonly kind: 'disabled' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'failed'; readonly message: string; readonly clearCode: boolean };

/**
 * R7 to R9: the code is always checked first (`POST /auth/mfa/verify` opens the
 * protected actions of this session), then `POST /auth/mfa/disable`. A wrong
 * code (409 `MFA_INVALID`) or too many tries (429) is said in the window and
 * the code is cleared; the network or the server keeps the code (the API takes
 * the same code again within its 30 seconds) and the second factor on.
 */
export async function disableMfa(
  code: string,
  deps: {
    readonly verify: (code: string) => Promise<unknown>;
    readonly disable: () => Promise<unknown>;
    readonly clearSession: () => void;
  },
): Promise<DisableMfaOutcome> {
  try {
    await deps.verify(code);
    await deps.disable();
  } catch (err) {
    if (isExpired(err)) {
      deps.clearSession();
      return { kind: 'expired' };
    }
    if (err instanceof ApiClientError && err.code === 'MFA_INVALID') {
      return { kind: 'failed', message: SECURITY_TEXTS.invalidCode, clearCode: true };
    }
    if (err instanceof ApiClientError && err.status === 429) {
      return { kind: 'failed', message: SECURITY_TEXTS.rateLimited, clearCode: true };
    }
    return { kind: 'failed', message: SECURITY_TEXTS.disableFailed, clearCode: false };
  }
  return { kind: 'disabled' };
}
