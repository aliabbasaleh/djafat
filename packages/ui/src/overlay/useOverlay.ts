'use client';

import { useCallback, useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The overlays open right now, the last one on top. Only the top one answers Escape and Tab (FEAT-032: the
 * « Toujours en pause » reminder can open over the refusal dialog — one Escape closes the reminder only), and a
 * popover's outside press (FEAT-041 review: « Retirer ce plat ? » opened from the mini-panier).
 */
const openOverlays: symbol[] = [];

/**
 * Shared overlay behaviour for `Modal`/`Drawer`/`Popover` (docs/21 §4):
 * traps focus inside `ref` while `open`, closes on Escape, and restores
 * focus to whatever was focused before opening. No dependency needed for
 * this — it is a handful of well-understood DOM operations.
 *
 * Only opening and closing re-run it: `onClose` is read from a ref, so a parent that re-renders with a new
 * function (a clock every 30 s, a list read every 20 s) never moves the focus out of a field being typed in
 * (FEAT-032 review).
 *
 * Returns `isOnTop()`: true while this overlay is open and no other one is open above it.
 */
export function useOverlay(
  open: boolean,
  onClose: () => void,
  containerRef: React.RefObject<HTMLElement | null>,
): () => boolean {
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const tokenRef = useRef<symbol | null>(null);

  useEffect(() => {
    if (!open) return;

    const token = Symbol('overlay');
    tokenRef.current = token;
    openOverlays.push(token);
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const container = containerRef.current;
    const focusables = container?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    (focusables?.[0] ?? container)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (openOverlays[openOverlays.length - 1] !== token) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !container) return;
      const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (nodes.length === 0) return;
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const at = openOverlays.indexOf(token);
      if (at !== -1) openOverlays.splice(at, 1);
      if (tokenRef.current === token) tokenRef.current = null;
      previouslyFocused.current?.focus();
    };
  }, [open, containerRef]);

  return useCallback(
    () => tokenRef.current !== null && openOverlays[openOverlays.length - 1] === tokenRef.current,
    [],
  );
}
