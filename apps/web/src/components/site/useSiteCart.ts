'use client';

import { useSyncExternalStore } from 'react';
import { siteCart } from '@/lib/site-cart';
import { EMPTY_SITE_CART, type SiteCartState } from '@/lib/site-cart-store';

/**
 * FEAT-041 (SPEC-041-03 R5): the page's one cart state — the bar's button, « Voir le panier », the
 * menu's counters, the cart column and the mini-cart all read it. The server render (and the first
 * client render) sees an empty cart, read once the page runs.
 */
export function useSiteCart(): SiteCartState {
  return useSyncExternalStore(siteCart.subscribe, siteCart.getSnapshot, getServerSnapshot);
}

function getServerSnapshot(): SiteCartState {
  return EMPTY_SITE_CART;
}
