'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cx } from '../utils/cx.js';
import { useOverlay } from './useOverlay.js';
import styles from './Overlay.module.css';

export interface PopoverProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly trigger: ReactNode;
  readonly children: ReactNode;
  readonly align?: 'start' | 'end';
  /** FEAT-027: the panel's accessible name (« Notifications », « Livrer à »). */
  readonly label?: string | undefined;
  readonly className?: string;
}

/**
 * A small anchored panel (a filter menu, an account menu) — no backdrop, closes on outside click or Escape.
 * A window opened from inside it (« Retirer ce plat ? » in the mini-panier) sits outside it in the page: while
 * such a window is open above it, a press there is not an outside click (FEAT-041 review).
 */
export function Popover({
  open,
  onClose,
  trigger,
  children,
  align = 'start',
  label,
  className,
}: PopoverProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isOnTop = useOverlay(open, onClose, panelRef);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!isOnTop()) return;
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) onClose();
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, onClose, isOnTop]);

  return (
    <div ref={wrapRef} className={styles['popoverWrap']}>
      {trigger}
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          className={cx(styles['popover'], align === 'end' && styles['align-end'], className)}
        >
          {children}
        </div>
      )}
    </div>
  );
}
