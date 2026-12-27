'use client';

import { useEffect, useRef } from 'react';

/**
 * FEAT-044 (SPEC-044-03 R3 to R5, FEAT-044-Q18): while something typed would
 * be lost (`active`), a link of the site that would leave the page is held
 * back and handed to `onLink` (the page asks first), and closing or reloading
 * the tab shows the browser's own warning. The back button is not stopped
 * (R7); nothing is stored (R8).
 *
 * The listener runs at the capture phase on the document, before Next's
 * `Link`, which does not navigate once the click's default is prevented.
 */
export function useLeaveGuard(active: boolean, onLink: (href: string) => void): void {
  const onLinkRef = useRef(onLink);
  onLinkRef.current = onLink;

  useEffect(() => {
    if (!active) return;
    const onClick = (e: MouseEvent) => {
      const href = leavingHref(e);
      if (href === null) return;
      e.preventDefault();
      onLinkRef.current(href);
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Older browsers show their warning only when `returnValue` is set.
      e.returnValue = '';
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [active]);
}

/** The targets that open in this tab (`_top`, `_parent`: the page holding this one, still this tab). */
const SAME_TAB: ReadonlySet<string> = new Set(['', '_self', '_top', '_parent']);

/**
 * The page a click would open in this tab, on this site, away from this page
 * (path, query and hash), or null: a click with a modifier key or another
 * button, a link to another tab, a download, another site (`tel:`, WhatsApp),
 * or this same page (an anchor) loses nothing (R4).
 */
function leavingHref(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0) return null;
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return null;
  const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement)) return null;
  if (!SAME_TAB.has(link.target) || link.hasAttribute('download')) return null;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
