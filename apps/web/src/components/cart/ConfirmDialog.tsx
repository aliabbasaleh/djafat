'use client';

import { useEffect, useRef } from 'react';
import { AdaptiveDialog, Text } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import styles from './Cart.module.css';

/**
 * FEAT-041 (SPEC-041-03 point 1, FEAT-041-Q08, Q22): a question before a change that cannot be
 * taken back — « Retirer ce plat ? », « Vider le panier ? ». « Garder » first, the choice without
 * risk; from the bottom on a phone, centred on a computer (`AdaptiveDialog`).
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Garder',
  confirmVariant = 'danger',
  busy = false,
  error = null,
  onConfirm,
  onClose,
  returnFocus,
}: {
  readonly open: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  /** FEAT-043 (SPEC-043-02 UI): « Recommander »'s question keeps FEAT-027's « Annuler ». */
  readonly cancelLabel?: string;
  /** FEAT-043: « Remplacer » keeps FEAT-027's main button. */
  readonly confirmVariant?: 'danger' | 'primary';
  readonly busy?: boolean;
  /**
   * FEAT-045 (SPEC-045-02 R10): why the confirmed action failed, said in the window, which stays
   * open so that the button can try again.
   */
  readonly error?: string | null;
  readonly onConfirm: () => void;
  readonly onClose: () => void;
  /**
   * Where the focus goes once the window closes when the button that opened it has left with its line
   * (SPEC-041-03 UI: the focus comes back to the opener — or, when it is gone, near it).
   */
  readonly returnFocus?: () => HTMLElement | null;
}) {
  const wasOpen = useRef(false);
  const returnRef = useRef(returnFocus);
  returnRef.current = returnFocus;
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    // The window has given the focus back (its own effect, run before this one); only a lost focus moves.
    const active = document.activeElement;
    if (active && active !== document.body) return;
    returnRef.current?.()?.focus();
  }, [open]);

  return (
    <AdaptiveDialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <div className={styles['dialogActions']}>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <Text>{message}</Text>
      {error && <Alert tone="danger">{error}</Alert>}
    </AdaptiveDialog>
  );
}

/** « Poulet braisé — Entier »: the dish and its choices. */
export function lineTitle(line: {
  readonly name: string;
  readonly optionNames: readonly string[];
}): string {
  return line.optionNames.length > 0 ? `${line.name} — ${line.optionNames.join(', ')}` : line.name;
}

/** The first control of the page's `main`: the top of a cart whose line left with its button. */
export function firstControlOfMain(): HTMLElement | null {
  return (
    document
      .querySelector('main')
      ?.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])') ?? null
  );
}
