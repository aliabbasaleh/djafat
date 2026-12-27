'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { Route } from 'next';
import { usePathname, useRouter } from 'next/navigation';
import { useToast } from '@djafat/ui';
import { siteCart } from '@/lib/site-cart';
import type { SiteCartAdd, SiteCartUndo } from '@/lib/site-cart-store';
import { CHANGE_FAILED } from './useConfirmRemove';
import { OtherRestaurantDialog } from './OtherRestaurantDialog';

/** SPEC-041-02 point 4: « Ajouté au panier » stays 5 s (longer while pointed at or focused). */
export const ADDED_MS = 5_000;
/** One cart message at a time: the last one replaces the previous (FEAT-041-Q26). */
const CART_TOAST = 'cart';

export const ADD_FAILED = 'Impossible d’ajouter ce plat. Réessayez dans un instant.';
export const DISH_GONE = 'Ce plat n’est plus disponible.';
/** SPEC-041-02 « Erreurs »: a dish already there 99 times. */
export const DISH_FULL = '99 au plus pour ce plat.';

interface Pending {
  readonly input: SiteCartAdd;
  readonly cartRestaurantName: string | null;
  readonly onAdded: (() => void) | undefined;
}

/**
 * FEAT-041 (SPEC-041-02): one add to the page's cart, from the menu's « + », a counter or the
 * dish's « Ajouter » — « Ajouté au panier » with « Annuler », the question when the cart holds
 * another restaurant's dishes, the failure message, and `/compte` when the browser cannot keep a
 * visitor's cart (R4). `dialog` is rendered by the caller.
 */
export function useCartAdd(): {
  readonly add: (input: SiteCartAdd, options?: { onAdded?: () => void }) => Promise<boolean>;
  readonly busy: boolean;
  readonly dialog: ReactNode;
} {
  const router = useRouter();
  const pathname = usePathname();
  const { show, dismiss } = useToast();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const running = useRef(false);

  function announceAdded(undo: SiteCartUndo | null) {
    if (!undo) {
      show('Ajouté au panier', { durationMs: ADDED_MS, key: CART_TOAST, tone: 'success' });
      return;
    }
    let stop: (() => void) | null = null;
    const id = show('Ajouté au panier', {
      durationMs: ADDED_MS,
      key: CART_TOAST,
      tone: 'success',
      action: {
        label: 'Annuler',
        onAction: () => {
          stop?.();
          void undo.run().then((ok) => {
            if (!ok) show(CHANGE_FAILED, { tone: 'danger', key: CART_TOAST });
          });
        },
      },
    });
    // R3: the cart changed since (another tab, another touch) — « Annuler » is no longer offered.
    stop = siteCart.subscribe(() => {
      if (!undo.valid()) {
        dismiss(id);
        stop?.();
      }
    });
    setTimeout(() => stop?.(), 60_000);
  }

  async function add(input: SiteCartAdd, options?: { onAdded?: () => void }): Promise<boolean> {
    if (running.current) return false; // R2: a second touch waits for the first.
    running.current = true;
    setBusy(true);
    try {
      const result = await siteCart.add(input);
      switch (result.kind) {
        case 'added':
          announceAdded(result.undo);
          options?.onAdded?.();
          return true;
        case 'conflict':
          setPending({
            input,
            cartRestaurantName: result.cartRestaurantName,
            onAdded: options?.onAdded,
          });
          return false;
        case 'unavailable':
          show(DISH_GONE, { tone: 'warning', key: CART_TOAST });
          router.refresh();
          return false;
        case 'sign-in':
          router.push(`/compte?redirect=${encodeURIComponent(pathname)}` as Route);
          return false;
        case 'full':
          show(DISH_FULL, { tone: 'warning', key: CART_TOAST });
          return false;
        default:
          show(ADD_FAILED, { tone: 'danger', key: CART_TOAST });
          return false;
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function replace() {
    if (!pending) return;
    const { input, onAdded } = pending;
    setBusy(true);
    const result = await siteCart.add({ ...input, replace: true });
    setBusy(false);
    setPending(null);
    if (result.kind === 'added') {
      announceAdded(null); // FEAT-041-Q21: no « Annuler » after « Vider et ajouter ».
      onAdded?.();
    } else if (result.kind === 'sign-in') {
      router.push(`/compte?redirect=${encodeURIComponent(pathname)}` as Route);
    } else {
      show(result.kind === 'unavailable' ? DISH_GONE : ADD_FAILED, {
        tone: 'danger',
        key: CART_TOAST,
      });
    }
  }

  return {
    add,
    busy,
    dialog: (
      <OtherRestaurantDialog
        open={pending !== null}
        cartRestaurantName={pending?.cartRestaurantName ?? null}
        restaurantName={pending?.input.restaurant.name ?? ''}
        busy={busy}
        onKeep={() => setPending(null)}
        onReplace={() => void replace()}
      />
    ),
  };
}
