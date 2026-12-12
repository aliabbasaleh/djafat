'use client';

import { useCallback, useSyncExternalStore } from 'react';

function hasMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

/**
 * FEAT-032 (SPEC-032-01 R2, SPEC-032-03 R1, SPEC-032-05 R2): whether a media query holds, kept up to date — the
 * order board's tabs or columns, a dialog from the bottom or centred, the dish's panel at the side or from the
 * bottom. `false` where the browser has no `matchMedia` (the tests) and while a server-rendered page hydrates, so a
 * screen starts in its phone layout and never mismatches the server's HTML.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!hasMatchMedia()) return () => {};
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => (hasMatchMedia() ? window.matchMedia(query).matches : false),
    () => false,
  );
}

/** The width from which the consoles show their side menu and columns (FEAT-026, SPEC-026-01). */
export const WIDE_QUERY = '(min-width: 905px)';
