'use client';

import { useSiteCart } from './useSiteCart';

export interface CartSummary {
  readonly count: number;
  readonly totalMinor: bigint;
  readonly currency: string;
}

/**
 * FEAT-027 (SPEC-027-01 R5, SPEC-027-04 R4, R6): the cart's number of dishes and total, for the
 * cart button and the cart bar — the browser's cart for a visitor, the account's for a signed-in
 * customer, after moving the browser's cart there if it has one. FEAT-041: a reader of the page's
 * one cart state (`useSiteCart`), so every reader shows the same number at the same time, and
 * another tab's change is seen too (SPEC-041-03 R5, point 3).
 */
export function useCartSummary(): CartSummary {
  const { count, subtotalMinor, currency } = useSiteCart();
  return { count, totalMinor: subtotalMinor, currency };
}
