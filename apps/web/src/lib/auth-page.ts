/**
 * FEAT-055 (SPEC-055-02): on `<html>` while « Mon compte » shows its sign-in card. The site's bar,
 * footer and tabs step aside under it (`globals.css`). `lib/pre-paint.ts` sets it before the first
 * paint, so a visit that opens on the card never shows the bar; the page then keeps it in step.
 */
export const AUTH_PAGE_MARK = 'data-auth-page';

/** The one page with the card. */
export const AUTH_PAGE_PATH = '/compte';

export function setAuthPage(on: boolean): void {
  document.documentElement.toggleAttribute(AUTH_PAGE_MARK, on);
}
