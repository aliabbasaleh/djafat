import { api } from './api';
import { isAuthenticated } from './auth-storage';
import { makeHandover } from './cart-handover';
import { loadCatalogIndex } from './catalog-index';
import { guestCartAvailable, readGuestCart, writeGuestCart } from './guest-cart';
import { createSiteCartStore } from './site-cart-store';

/**
 * FEAT-027 (SPEC-027-04 R4): the one handover of the visitor's cart for the whole page — the cart
 * button, the cart bar and `/panier` share it, so it runs once at a time.
 */
export const handoverGuestCart = makeHandover(api);

/** FEAT-041 (SPEC-041-03 R5): the one state of the cart for the page (`site-cart-store.ts`). */
export const siteCart = createSiteCartStore({
  cart: api.cart,
  isSignedIn: isAuthenticated,
  handover: handoverGuestCart,
  guest: { available: guestCartAvailable, read: readGuestCart, write: writeGuestCart },
  restaurants: () => loadCatalogIndex(api),
  window: typeof window === 'undefined' ? null : window,
});
