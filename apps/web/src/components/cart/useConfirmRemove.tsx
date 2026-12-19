'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useToast } from '@djafat/ui';
import { siteCart } from '@/lib/site-cart';
import type { SiteCartLine } from '@/lib/site-cart-store';
import { ConfirmDialog, lineTitle } from './ConfirmDialog';

/** SPEC-041-03 « Erreurs »: a change that failed. */
export const CHANGE_FAILED = 'Impossible de modifier le panier. Réessayez.';

/**
 * FEAT-041 (SPEC-041-03-SC01 to SC03): « Retirer ce plat ? » before a line of the page's cart goes
 * — from « − » at 1 on the menu, the cart column or the mini-cart. « Garder » changes nothing.
 */
export function useConfirmRemove({
  returnFocus,
}: {
  /** Where the focus goes when the line, and the « − » that asked, have left (SPEC-041-03 UI). */
  readonly returnFocus?: (line: SiteCartLine) => HTMLElement | null;
} = {}): {
  readonly ask: (line: SiteCartLine) => void;
  readonly dialog: ReactNode;
} {
  const { show } = useToast();
  const [line, setLine] = useState<SiteCartLine | null>(null);
  const [busy, setBusy] = useState(false);
  /** The line asked about, still known once the window has closed. */
  const asked = useRef<SiteCartLine | null>(null);

  async function confirm() {
    if (!line) return;
    setBusy(true);
    const ok = await siteCart.remove(line.key);
    setBusy(false);
    setLine(null);
    if (!ok) show(CHANGE_FAILED, { tone: 'danger', key: 'cart' });
  }

  return {
    ask: (next) => {
      asked.current = next;
      setLine(next);
    },
    dialog: (
      <ConfirmDialog
        open={line !== null}
        title="Retirer ce plat ?"
        message={line ? `${lineTitle(line)} sera retiré du panier.` : ''}
        confirmLabel="Retirer"
        busy={busy}
        onConfirm={() => void confirm()}
        onClose={() => setLine(null)}
        returnFocus={() => (asked.current && returnFocus ? returnFocus(asked.current) : null)}
      />
    ),
  };
}
