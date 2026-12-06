'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth-storage';
import { serverCartSummary } from '@/lib/cart-summary';
import { guestCount, guestSubtotalMinor, readGuestCart } from '@/lib/guest-cart';
import { handoverGuestCart } from '@/lib/site-cart';

export interface CartSummary {
  readonly count: number;
  readonly totalMinor: bigint;
  readonly currency: string;
}

/**
 * FEAT-027 (SPEC-027-01 R5, SPEC-027-04 R4, R6): the cart's number of dishes and total, for the
 * cart button and the cart bar — the browser's cart for a visitor, the account's for a signed-in
 * customer, after moving the browser's cart there if it has one. Read again on every
 * `djafat:cart-changed` and `djafat:auth-changed`.
 */
export function useCartSummary(): CartSummary {
  const [summary, setSummary] = useState<CartSummary>({
    count: 0,
    totalMinor: 0n,
    currency: 'XAF',
  });

  // Only the latest read counts: an older answer arriving late never overwrites a newer one.
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const read = ++latest.current;
    const show = (next: CartSummary) => {
      if (read === latest.current) setSummary(next);
    };
    if (!isAuthenticated()) {
      const guest = readGuestCart();
      show({ count: guestCount(guest), totalMinor: guestSubtotalMinor(guest), currency: 'XAF' });
      return;
    }
    try {
      await handoverGuestCart();
    } catch {
      // The browser's cart is kept; the next read tries again (SPEC-027-04 « Erreurs »).
    }
    try {
      const { cart } = await api.cart.getCart();
      show({ ...serverCartSummary(cart), currency: cart?.currency ?? 'XAF' });
    } catch {
      show({ count: 0, totalMinor: 0n, currency: 'XAF' });
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener('djafat:cart-changed', onChange);
    window.addEventListener('djafat:auth-changed', onChange);
    return () => {
      window.removeEventListener('djafat:cart-changed', onChange);
      window.removeEventListener('djafat:auth-changed', onChange);
    };
  }, [refresh]);

  return summary;
}
