import Constants from 'expo-constants';
import {
  createApiClient,
  djafatAppUrl,
  supportLinks,
  watchedFetch,
  whatsappHelpHref,
  type ApiClient,
  type RenewedTokens,
  type SessionRenewal,
} from '@djafat/sdk';

const apiBaseUrl =
  (Constants.expoConfig?.extra as { apiBaseUrl?: string } | undefined)?.apiBaseUrl ??
  'http://localhost:3001/v1';

/**
 * FEAT-046 (SPEC-046-01 R3, FEAT-046-Q21): « Lire les conditions d’utilisation » — the site's
 * terms, the app's one link to the site; null (no link) when the site's address is not known.
 * The sign-up itself is the app's own (`/signup`): no link to the site's form any more (R1).
 */
const SITE_URL = djafatAppUrl(apiBaseUrl, 'site');
export const TERMS_URL = SITE_URL ? `${SITE_URL}/conditions` : null;

const numbers = Constants.expoConfig?.extra as
  | { orderNumber?: string; callNumber?: string }
  | undefined;

/** FEAT-029 (SPEC-029-01 R4): the sign-in help line's WhatsApp link, or null (no line). */
export const HELP_HREF = whatsappHelpHref(numbers?.orderNumber);

/** FEAT-051 (SPEC-051-02 R2): « Appeler DJAFAT » and WhatsApp, wherever the app says to call. */
export const SUPPORT_LINKS = supportLinks({
  order: numbers?.orderNumber,
  call: numbers?.callNumber,
});

/**
 * A module-level mutable slot, not React state: the `ApiClient` singleton is
 * created once at import time (same convention every other app's `lib/api.ts`
 * uses), but the access token changes over the session's lifetime as the
 * `AuthProvider` loads/signs in/out. `setApiSession` is the one place
 * that writes it (and the SDK, when it renews the session) — called from `AuthProvider` whenever its own state changes,
 * never read or written anywhere else.
 */
let currentAccessToken: string | null = null;
let currentRefreshToken: string | null = null;

/** Called by the `AuthProvider` whenever its session changes: load, sign in, sign out. */
export function setApiSession(session: { access: string; refresh: string } | null): void {
  currentAccessToken = session?.access ?? null;
  currentRefreshToken = session?.refresh ?? null;
}

type RenewalListener = (tokens: RenewedTokens | null) => void | Promise<void>;
const renewalListeners = new Set<RenewalListener>();

/**
 * FE-02: the `AuthProvider` hears about a renewed session (the new tokens, to
 * persist) or one the API refused to renew (null: sign out locally).
 */
export function onSessionRenewal(listener: RenewalListener): () => void {
  renewalListeners.add(listener);
  return () => {
    renewalListeners.delete(listener);
  };
}

async function notifyRenewal(tokens: RenewedTokens | null): Promise<void> {
  for (const listener of renewalListeners) await listener(tokens);
}

/** What a courier client is given: where its access token is, and how it renews its session. */
export interface CourierClientWiring {
  readonly getAccessToken: () => string | null;
  readonly session: SessionRenewal;
}

/**
 * Every client of the app talks to the same API through the same watched `fetch`: a request
 * that gets no answer at all tells the offline banner (FEAT-046, SPEC-046-05 R1, R7).
 */
function courierClient(wiring: CourierClientWiring): ApiClient {
  return createApiClient({
    baseUrl: apiBaseUrl,
    fetchImpl: watchedFetch((input, init) => globalThis.fetch(input, init)),
    ...wiring,
  });
}

/**
 * FEAT-046 (SPEC-046-02 R1, FEAT-046-Q08): a second client for a session held in memory only —
 * an account that is not a courier yet, on « Devenir livreur avec ce compte ». Its tokens are
 * its own: nothing of it is stored, and `api` below never sees them.
 */
export function createHeldClient(wiring: CourierClientWiring): ApiClient {
  return courierClient(wiring);
}

export const api = courierClient({
  getAccessToken: () => currentAccessToken,
  // FE-02: access tokens last 15 minutes. On a 401 the SDK renews the session
  // once and retries. Memory is updated first, so the rotated refresh token
  // replaces the spent one at once; SecureStore follows through the listener.
  session: {
    getRefreshToken: () => currentRefreshToken,
    saveTokens: async (tokens) => {
      currentAccessToken = tokens.access;
      currentRefreshToken = tokens.refresh;
      await notifyRenewal(tokens);
    },
    onSessionExpired: async () => {
      currentAccessToken = null;
      currentRefreshToken = null;
      await notifyRenewal(null);
    },
  },
});
