'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { rememberCartNotice } from '@/lib/cart-handover';
import { applyReorder, nothingToReorder, planReorder, type ReorderPlan } from '@/lib/reorder';
import { ConfirmDialog } from './cart/ConfirmDialog';

/** SPEC-043-02 R5 (SPEC-027-05 « Erreurs »): the network, the session or the pace failed. */
export const REORDER_FAILED = 'Impossible de recommander pour le moment';
/** SPEC-043-02 point 2 (FEAT-043-Q15): none of the order's dishes is offered any more. */
export const NOTHING_LEFT = 'Les plats de cette commande ne sont plus proposés.';

export interface ReorderMessage {
  readonly tone: 'danger' | 'warning';
  readonly text: string;
}

/**
 * FEAT-043 (SPEC-043-02, SPEC-043-03 point 5): « Recommander », the same for « Mes commandes » and
 * the home page. First the order's dishes are checked (reads only); nothing left: a message, no
 * question, the cart untouched. Otherwise, a cart with dishes asks « Remplacer votre panier par
 * cette commande ? » (« Annuler » changes nothing); then the cart is filled and `/panier` opens,
 * naming the dishes left aside. One at a time (R6).
 */
export function useReorder(): {
  /** The order being put back, while it works. */
  readonly busyId: string | null;
  readonly message: ReorderMessage | null;
  readonly start: (orderId: string) => void;
  readonly dialog: ReactNode;
} {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [asking, setAsking] = useState<{
    readonly orderId: string;
    readonly plan: ReorderPlan;
  } | null>(null);
  const [message, setMessage] = useState<ReorderMessage | null>(null);
  /** R6: a second touch while the first works does nothing (state updates are not immediate). */
  const working = useRef(false);

  async function putBack(plan: ReorderPlan, replaceCart: boolean) {
    const { missing } = await applyReorder(api, plan, { replaceCart });
    rememberCartNotice({ replaced: false, missing });
    window.dispatchEvent(new Event('djafat:cart-changed'));
    router.push('/panier' as Route);
  }

  async function run(orderId: string, step: () => Promise<void>) {
    if (working.current) return;
    working.current = true;
    setMessage(null);
    setBusyId(orderId);
    try {
      await step();
    } catch {
      setMessage({ tone: 'danger', text: REORDER_FAILED });
    } finally {
      working.current = false;
      setBusyId(null);
    }
  }

  function start(orderId: string) {
    void run(orderId, async () => {
      const plan = await planReorder(api, orderId);
      if (nothingToReorder(plan)) {
        setMessage({ tone: 'warning', text: NOTHING_LEFT });
        return;
      }
      const { cart } = await api.cart.getCart();
      if (cart && cart.items.length > 0) {
        setAsking({ orderId, plan });
        return;
      }
      await putBack(plan, false);
    });
  }

  function confirmReplace() {
    if (!asking) return;
    const { orderId, plan } = asking;
    setAsking(null);
    void run(orderId, () => putBack(plan, true));
  }

  return {
    busyId,
    message,
    start,
    dialog: (
      <ConfirmDialog
        open={asking !== null}
        title="Remplacer votre panier par cette commande ?"
        message="Les plats de votre panier actuel seront retirés."
        cancelLabel="Annuler"
        confirmLabel="Remplacer"
        confirmVariant="primary"
        onConfirm={confirmReplace}
        onClose={() => setAsking(null)}
      />
    ),
  };
}
