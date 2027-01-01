import { ApiClientError, NETWORK_MESSAGE, type Cart } from '@djafat/sdk';
import type { RestaurantAvailabilityStatus } from '@djafat/sdk';
import { acceptsOrders } from './menu-view';

/**
 * FEAT-051 (SPEC-051-03, audit FE-20): why the cart has no total, or cannot be ordered, in the
 * customer's words — the server says it in English, for developers. The dish at fault is named, so
 * the page can offer to remove it. Pure.
 */
export interface CartRefusal {
  readonly message: string;
  /** The cart's line at fault, when it is one. */
  readonly itemId: string | null;
}

export const TOTAL_FAILED = 'Impossible de calculer le total pour le moment.';
export const ORDER_FAILED = 'Impossible de créer la commande. Vérifiez votre panier et réessayez.';
export const RESTAURANT_GONE =
  'Ce restaurant n’est plus sur DJAFAT pour le moment. Videz le panier pour commander ailleurs.';

const text = (message: string): CartRefusal => ({ message, itemId: null });

/** `details: { cartItemId }` (`apps/api/src/modules/carts/carts.service.ts`), when it is there. */
function faultyItem(err: ApiClientError, cart: Cart | null): Cart['items'][number] | null {
  const details = err.details;
  const id =
    details && typeof details === 'object' && 'cartItemId' in details ? details.cartItemId : null;
  return cart?.items.find((item) => item.id === id) ?? null;
}

/** What the restaurant's state says on the cart; null when it takes orders, or is not known. */
export function closedCartText(
  name: string | null,
  availability: RestaurantAvailabilityStatus | null | undefined,
): string | null {
  if (!availability || acceptsOrders(availability)) return null;
  return `${name ?? 'Ce restaurant'} est fermé pour le moment. Votre panier est gardé : vous pourrez commander dès sa réouverture.`;
}

/**
 * R1: the refusal in words. `NOT_FOUND` is the restaurant (no longer listed) when pricing the cart;
 * when ordering it may be the address too — the page decides, then asks for this one.
 */
export function cartRefusal(
  err: unknown,
  cart: Cart | null,
  restaurantName: string | null,
  fallback: string,
): CartRefusal {
  if (!(err instanceof ApiClientError)) return text(fallback);
  const item = faultyItem(err, cart);
  switch (err.code) {
    case 'CART_ITEM_UNAVAILABLE':
      return item
        ? {
            message: `${item.name} n’est plus disponible. Retirez ce plat du panier pour commander.`,
            itemId: item.id,
          }
        : text('Un plat de votre panier n’est plus disponible. Retirez-le pour commander.');
    case 'CART_ITEM_INVALID_OPTIONS':
      return item
        ? {
            message: `Les options de ${item.name} ont changé. Retirez ce plat, puis ajoutez-le de nouveau avec vos choix.`,
            itemId: item.id,
          }
        : text(
            'Les options d’un plat ont changé. Retirez-le, puis ajoutez-le de nouveau avec vos choix.',
          );
    case 'RESTAURANT_CLOSED':
      return text(closedCartText(restaurantName, 'CLOSED')!);
    case 'NOT_FOUND':
      return text(RESTAURANT_GONE);
    case 'CART_EMPTY':
      return text('Votre panier est vide.');
    case 'NETWORK':
      return text(NETWORK_MESSAGE);
    default:
      return text(fallback);
  }
}
