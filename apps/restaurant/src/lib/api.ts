import {
  createApiClient,
  djafatAppUrl,
  watchedFetch,
  webLocksMutex,
  type ApiClient,
  type HeldClientFactory,
} from '@djafat/sdk';
import { clearSession, getAccessToken, getRefreshToken, updateTokens } from './auth-storage';

const baseUrl = process.env['NEXT_PUBLIC_API_BASE_URL'] ?? 'http://localhost:3001/v1';

/** FEAT-038: the API's address, for the photos it serves (`canResizePhoto`). */
export const API_BASE_URL = baseUrl;

/**
 * FEAT-048 (SPEC-048-01 R3, R9): « Lire les conditions d’utilisation » — the site's terms, the
 * console's one link to the site; null (no link) when the site's address is not known.
 */
const SITE_URL = djafatAppUrl(baseUrl, 'site');
export const TERMS_URL = SITE_URL ? `${SITE_URL}/conditions` : null;

/** What every client of the console shares: the API's address and the watched requests. */
const shared = {
  baseUrl,
  // FEAT-048 (SPEC-048-04 R1): in the browser, every request tells the offline banner whether
  // DJAFAT answers. `fetch` is called on the page (browsers refuse another receiver); the server
  // rendering keeps the plain one.
  ...(typeof window === 'undefined'
    ? {}
    : {
        fetchImpl: watchedFetch((input: RequestInfo | URL, init?: RequestInit) =>
          globalThis.fetch(input, init),
        ),
      }),
};

/** Same boundary as `apps/admin`/`apps/web`'s `lib/api.ts` — frontend code never imports a backend package directly. */
export const api = createApiClient({
  ...shared,
  getAccessToken: () => getAccessToken(),
  // FE-02: access tokens last 15 minutes. On a 401 the SDK renews the session
  // once and retries; tabs share localStorage, so they renew one at a time
  // (two renewals with the same refresh token would trip reuse detection).
  session: {
    getRefreshToken,
    saveTokens: updateTokens,
    onSessionExpired: clearSession,
    withLock: webLocksMutex('djafat.restaurant.session'),
  },
});

/**
 * FEAT-048 (SPEC-048-02 R1): a second client for a session held in memory only — an account that
 * has no restaurant yet. Its tokens are its own: nothing of it is stored, `api` never sees them.
 */
export const createHeldClient: HeldClientFactory = (wiring): ApiClient =>
  createApiClient({ ...shared, ...wiring });
