import type { SignedIn } from './auth.js';
import type { ApiClient } from './client.js';
import type { SessionRenewal } from './http.js';

/**
 * FEAT-046 (SPEC-046-02 R1, R4, R5; FEAT-046-Q08): the session of an account that signed in
 * without the app's role, held in memory while it takes that role — never in the phone's or
 * the browser's storage, and never used by the app's own screens. FEAT-048 (SPEC-048-02 R8):
 * shared by the courier app (« Devenir livreur ») and the restaurant console (« Inscrire mon
 * restaurant »).
 *
 * - Its client renews its own session (15-minute access tokens) and tells `onExpired` once when
 *   the API refuses (SPEC-046-02 « Erreurs »: the session expired or was closed elsewhere).
 * - `renew()` renews once for the new role and hands the tokens over; `forget()` then drops them:
 *   the held client never renews again, so the rotated refresh token is the app's alone (two
 *   renewals with one refresh token would trip the API's reuse detection).
 * - `close()` is « Annuler »: the session is closed on the server, then forgotten.
 */
export interface HeldSession {
  /** Calls made with the held session (`GET /me`, `POST /me/roles/*`…). */
  readonly api: ApiClient;
  /** What the sign-in returned: the account as it was, and the device token, kept in memory. */
  readonly signedIn: SignedIn;
  /** Renews once; the new tokens, or null when they cannot be had (network, refused). */
  renew(): Promise<{ readonly access: string; readonly refresh: string } | null>;
  /** Drops the tokens: no call carries them, nothing renews them any more. */
  forget(): void;
  /** « Annuler »: `POST /auth/logout` (renewing once if the access token expired), then forget. */
  close(): Promise<void>;
}

/** How the held client is made: the app's own client, with this session's token slots. */
export type HeldClientFactory = (wiring: {
  readonly getAccessToken: () => string | null;
  readonly session: SessionRenewal;
}) => ApiClient;

export function holdSession(
  signedIn: SignedIn,
  makeClient: HeldClientFactory,
  onExpired: () => void,
): HeldSession {
  let access: string | null = signedIn.access;
  let refresh: string | null = signedIn.refresh;
  let alive = true;
  /** While true, a refused renewal says nothing: the caller handles it (the last renewal, « Annuler »). */
  let quiet = false;

  const forget = (): void => {
    alive = false;
    access = null;
    refresh = null;
  };

  const api = makeClient({
    getAccessToken: () => access,
    session: {
      getRefreshToken: () => refresh,
      saveTokens: (tokens) => {
        if (!alive) return;
        access = tokens.access;
        refresh = tokens.refresh;
      },
      onSessionExpired: () => {
        if (!alive) return;
        forget();
        if (!quiet) onExpired();
      },
    },
  });

  return {
    api,
    signedIn,
    async renew() {
      if (!alive) return null;
      quiet = true;
      try {
        const renewed = await api.renewSession(access);
        return renewed && alive && access && refresh ? { access, refresh } : null;
      } finally {
        quiet = false;
      }
    },
    forget,
    async close() {
      quiet = true;
      try {
        await api.auth.signOut({ refresh, clearLocal: forget });
      } finally {
        quiet = false;
        forget();
      }
    },
  };
}
