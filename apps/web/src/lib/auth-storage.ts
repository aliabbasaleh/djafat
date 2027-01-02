/**
 * Minimal client-side session storage (Bloc 4, docs/22 §17.3). Bloc 1 built
 * the full OTP/session backend; no frontend ever consumed it before now —
 * the cart requires an authenticated actor, so this bloc adds the smallest
 * possible bridge: the session is renewed on a 401 by the SDK (FE-02, `lib/api.ts`), no cookie/session-management UI,
 * just enough to reach `/v1/carts` and `/v1/orders` from the browser.
 * Documented as bounded, not a full identity frontend (docs/23 dette).
 */

/** Exported for `lib/pre-paint.ts` (FEAT-055, SPEC-055-02 R1). */
export const ACCESS_KEY = 'djafat.auth.access';
const REFRESH_KEY = 'djafat.auth.refresh';
/** Exported for `lib/pre-paint.ts`, which reads it before the first paint (FEAT-043, SPEC-043-01 point 6). */
export const USER_KEY = 'djafat.auth.user';

/**
 * FEAT-043 (SPEC-043-01 point 6): the mark on `<html>` of a signed-in visit. `lib/pre-paint.ts` sets it
 * when the page loads; signing in or out here keeps it in step on the open page — otherwise a
 * sign-out, then the home page reached without reloading, would show the greeting's empty place.
 */
export const SESSION_MARK = 'data-session';

function markSession(signedIn: boolean): void {
  if (signedIn) document.documentElement.setAttribute(SESSION_MARK, '');
  else document.documentElement.removeAttribute(SESSION_MARK);
}

export interface StoredUser {
  readonly id: string;
  readonly phone: string;
  readonly fullName: string | null;
  readonly roles: readonly string[];
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function getAccessToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

/** The stored refresh token, used by `lib/session.ts` to revoke the session (FEAT-004). */
export function getRefreshToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): StoredUser | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as StoredUser) : null;
  } catch {
    return null;
  }
}

export function setSession(session: { access: string; refresh: string; user: StoredUser }): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACCESS_KEY, session.access);
    window.localStorage.setItem(REFRESH_KEY, session.refresh);
    window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    markSession(true);
    window.dispatchEvent(new Event('djafat:auth-changed'));
  } catch {
    // Best-effort — a private-browsing tab with storage blocked simply can't stay logged in.
  }
}

/**
 * The SDK renewed the session (audit finding FE-02): store the new access
 * token and the ROTATED refresh token, which replaces the spent one. Not an
 * auth change (same user), so no `djafat:auth-changed` event.
 */
export function updateTokens(tokens: { access: string; refresh: string }): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACCESS_KEY, tokens.access);
    window.localStorage.setItem(REFRESH_KEY, tokens.refresh);
  } catch {
    // Best-effort, like setSession.
  }
}

export function clearSession(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ACCESS_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
    window.localStorage.removeItem(USER_KEY);
    markSession(false);
    window.dispatchEvent(new Event('djafat:auth-changed'));
  } catch {
    // Ignore.
  }
}

export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}

/**
 * FEAT-020 (SPEC-020-10 R4): the token of this browser as a remembered device.
 * It is NOT part of the session: `clearSession` (sign-out) keeps it, so the
 * next password login here skips the email code. One per browser — the last
 * account that chose « Se souvenir de cet appareil » (FEAT-020-Q20).
 */
const DEVICE_KEY = 'djafat.auth.device';

export function getDeviceToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(DEVICE_KEY);
  } catch {
    return null;
  }
}

export function setDeviceToken(token: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(DEVICE_KEY, token);
  } catch {
    // Best-effort, like the session: a code will simply be asked again.
  }
}
