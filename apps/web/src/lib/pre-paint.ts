import { SESSION_MARK, USER_KEY } from './auth-storage';

/**
 * FEAT-043 (SPEC-043-01 v2 point 6, FEAT-043-Q16): the script `app/layout.tsx` puts in `<head>`. It runs
 * while the page is parsed, before the first paint and before React: the session lives in the browser
 * (`localStorage`), which the server never sees, so only this can tell the first paint that the visit
 * is signed in. It sets `data-session` on `<html>`, and the home page keeps the greeting's line under
 * that mark (`HomeGreeting.module.css`) — the greeting then takes it without pushing the page down.
 * Signing in or out without reloading updates the mark (`lib/auth-storage.ts`).
 *
 * It reads what `HomeGreeting` reads (the stored user), changes nothing else and keeps nothing; a
 * browser that refuses storage simply gets no mark (the page then behaves as before).
 */
export function prePaintScript(): string {
  const args = [USER_KEY, SESSION_MARK].map((value) => JSON.stringify(value)).join(',');
  return `(function(k,m){try{if(window.localStorage.getItem(k))document.documentElement.setAttribute(m,'')}catch(e){}})(${args});`;
}
