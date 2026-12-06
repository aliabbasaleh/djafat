import { api } from './api';
import { makeHandover } from './cart-handover';

/**
 * FEAT-027 (SPEC-027-04 R4): the one handover of the visitor's cart for the whole page — the cart
 * button, the cart bar and `/panier` share it, so it runs once at a time.
 */
export const handoverGuestCart = makeHandover(api);
