import { createApiClient, watchedFetch, webLocksMutex } from '@djafat/sdk';
import { clearSession, getAccessToken, getRefreshToken, updateTokens } from './auth-storage';

const baseUrl = process.env['NEXT_PUBLIC_API_BASE_URL'] ?? 'http://localhost:3001/v1';

/** FEAT-036: the API's address, for what a merchant phone is told to call. */
export const apiBaseUrl = baseUrl;

/** Same boundary as `apps/web`'s `lib/api.ts` — frontend code never imports a backend package directly. */
export const api = createApiClient({
  baseUrl,
  getAccessToken: () => getAccessToken(),
  // FEAT-047 (SPEC-047-06 R1): in the browser, every request tells the offline banner whether
  // DJAFAT answers, as the site's does. `fetch` is called on the page (browsers refuse another
  // receiver); the server rendering keeps the plain one.
  ...(typeof window === 'undefined'
    ? {}
    : { fetchImpl: watchedFetch((input, init) => globalThis.fetch(input, init)) }),
  // FE-02: access tokens last 15 minutes. On a 401 the SDK renews the session
  // once and retries; tabs share localStorage, so they renew one at a time
  // (two renewals with the same refresh token would trip reuse detection).
  session: {
    getRefreshToken,
    saveTokens: updateTokens,
    onSessionExpired: clearSession,
    withLock: webLocksMutex('djafat.admin.session'),
  },
});
