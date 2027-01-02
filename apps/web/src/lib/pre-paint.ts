import { AUTH_PAGE_MARK, AUTH_PAGE_PATH } from './auth-page';
import { ACCESS_KEY, SESSION_MARK, USER_KEY } from './auth-storage';

/**
 * FEAT-043 (SPEC-043-01 v2 point 6, FEAT-043-Q16): the script `app/layout.tsx` puts in `<head>`. It runs
 * while the page is parsed, before the first paint and before React: the session lives in the browser
 * (`localStorage`), which the server never sees, so only this can tell the first paint that the visit
 * is signed in. It sets `data-session` on `<html>`, and the home page keeps the greeting's line under
 * that mark (`HomeGreeting.module.css`) — the greeting then takes it without pushing the page down.
 * Signing in or out without reloading updates the mark (`lib/auth-storage.ts`).
 *
 * FEAT-055 (SPEC-055-02 R1): a second script marks « Mon compte » opened without a session, whose
 * card shows alone: the site's bar is never seen there.
 *
 * It reads what `HomeGreeting` reads (the stored user), changes nothing else and keeps nothing; a
 * browser that refuses storage simply gets no mark (the page then behaves as before).
 */
export function prePaintScript(): string {
  const args = [USER_KEY, SESSION_MARK].map((value) => JSON.stringify(value)).join(',');
  return (
    `(function(k,m){try{if(window.localStorage.getItem(k))document.documentElement.setAttribute(m,'')}catch(e){}})(${args});` +
    authPageScript()
  );
}

/** The access token decides, as in `isAuthenticated`, which the page reads next. */
function authPageScript(): string {
  const args = [ACCESS_KEY, AUTH_PAGE_MARK, AUTH_PAGE_PATH]
    .map((value) => JSON.stringify(value))
    .join(',');
  return (
    `(function(k,m,p){if(window.location.pathname!==p)return;var s=null;` +
    `try{s=window.localStorage.getItem(k)}catch(e){}` +
    `if(s===null)document.documentElement.setAttribute(m,'')})(${args});`
  );
}

/** On `<html>`: the field opened before the site's scripts came, with the text typed in it. */
export const EARLY_SEARCH = 'data-early-search';
/** On `<html>`: the search's own script is there; the early one has nothing left to do. */
export const SEARCH_READY = 'data-search-ready';

/**
 * SPEC-027-02 v4 (R8): on a phone the bar shows a magnifier, whose window needs the site's scripts —
 * seconds away on a slow network. This small script comes with the page: until then, the magnifier
 * shows the bar's own field (a plain form, already in the page, `SiteHeader.module.css`) and the mark
 * keeps what is typed, for `SiteSearch` to open its window with.
 */
export function earlySearchScript(): string {
  const args = [EARLY_SEARCH, SEARCH_READY].map((value) => JSON.stringify(value)).join(',');
  return (
    `(function(m,r){var h=document.documentElement;` +
    `function near(e,s){return e.target&&e.target.closest&&e.target.closest(s)}` +
    `document.addEventListener('click',function(e){` +
    `if(h.hasAttribute(r)||!near(e,'[data-search-open]'))return;` +
    `if(h.hasAttribute(m)){h.removeAttribute(m);return}` +
    `var i=document.querySelector('[data-site-search] input[type=search]');` +
    `if(i){h.setAttribute(m,i.value);i.focus()}});` +
    `document.addEventListener('input',function(e){` +
    `if(h.hasAttribute(m)&&near(e,'[data-site-search]'))h.setAttribute(m,e.target.value)})})(${args});`
  );
}
