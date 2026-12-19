import { createApiClient, djafatAppUrl, webLocksMutex, type DjafatApp } from '@djafat/sdk';
import { clearSession, getAccessToken, getRefreshToken, updateTokens } from './auth-storage';
import { watchedFetch } from './connectivity';
import { sharedRead, withSharedRead } from './shared-reads';

const publicBaseUrl = process.env['NEXT_PUBLIC_API_BASE_URL'] ?? 'http://localhost:3001/v1';

/**
 * FEAT-022 (FEAT-022-Q15): the courier app and the restaurant console, found
 * from the API's address (`api.<domain>` → `livreur.<domain>`, `resto.<domain>`).
 */
export function appUrl(app: DjafatApp): string | null {
  return djafatAppUrl(publicBaseUrl, app);
}
/**
 * Server-rendered pages call the API directly (`API_INTERNAL_BASE_URL`), while
 * the browser may use a same-origin relative URL ("/v1") when the site and the
 * API sit behind one domain / reverse proxy. Defaults keep the old behaviour.
 */
const baseUrl =
  typeof window === 'undefined'
    ? (process.env['API_INTERNAL_BASE_URL'] ?? publicBaseUrl)
    : publicBaseUrl;

/**
 * Frontend API access is ONLY through `@djafat/sdk` (HTTP). Client code never
 * imports a backend package — enforced by `@djafat/eslint-config/next`.
 *
 * `getAccessToken` reads the browser's stored session on every request
 * (never cached) and safely returns `null` during server-side rendering,
 * where `apps/web`'s catalog pages already run happily unauthenticated
 * (docs/20 §3 — browsing DJAFAT never requires an account). Cart/order
 * calls only ever happen from Client Components, where the token is
 * actually available.
 */
const client = createApiClient({
  baseUrl,
  getAccessToken: () => getAccessToken(),
  // FEAT-042 (SPEC-042-03 R1, R2): in the browser, a request with no answer shows the offline
  // banner and any answer clears it. `fetch` is called on `globalThis` (browsers refuse it with any
  // other receiver) and read at each request; the server's rendering keeps the plain `fetch`.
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
    withLock: webLocksMutex('djafat.web.session'),
  },
});

/**
 * FEAT-039 (F-77): the cart and the addresses are read once for all the callers of the same moment
 * (the header, the « Livrer à » chip, the page) and the answer is reused for 2 s; every change to
 * them — and placing an order, which empties the cart — forgets it. A read for another session
 * (another access token) never reuses the previous one.
 */
const KEEP_MS = 2_000;
const session = () => getAccessToken() ?? '';
const cartRead = sharedRead(() => client.cart.getCart(), KEEP_MS, session);
const addressesRead = sharedRead(() => client.addresses.list(), KEEP_MS, session);

export const api: typeof client = {
  ...client,
  cart: withSharedRead(client.cart, {
    shared: { name: 'getCart', read: cartRead },
    untouched: ['quote'],
    forgets: [cartRead],
  }),
  addresses: withSharedRead(client.addresses, {
    shared: { name: 'list', read: addressesRead },
    untouched: ['get', 'getVoiceNote'],
    forgets: [addressesRead],
  }),
  // Placing (or cancelling) an order changes the cart on the server.
  orders: withSharedRead(client.orders, {
    untouched: ['get', 'tracking', 'deliveryCode'],
    forgets: [cartRead],
  }),
};
