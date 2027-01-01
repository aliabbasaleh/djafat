import { describe, expect, it } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, type Cart } from '@djafat/sdk';
import { accountCart } from '@/test/fake-api';
import { ORDER_FAILED, RESTAURANT_GONE, cartRefusal, closedCartText } from './cart-refusal';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-03, audit FE-20).

const cart = accountCart(2, 2000).cart as unknown as Cart;
const refused = (code: string, details?: unknown) =>
  new ApiClientError({ status: 409, code: code as never, message: 'Said in English.', details });
const say = (err: unknown) => cartRefusal(err, cart, 'Chez Fatimé', ORDER_FAILED);

describe('SPEC-051-03 — pourquoi le panier ne peut pas être commandé', () => {
  it('SPEC-051-03-SC01 — un plat épuisé est nommé, avec sa ligne', () => {
    expect(say(refused('CART_ITEM_UNAVAILABLE', { cartItemId: 'i-1' }))).toEqual({
      message: 'Poulet braisé n’est plus disponible. Retirez ce plat du panier pour commander.',
      itemId: 'i-1',
    });
    // without the line (an older server, a cart changed in another tab): still in French
    expect(say(refused('CART_ITEM_UNAVAILABLE')).message).toBe(
      'Un plat de votre panier n’est plus disponible. Retirez-le pour commander.',
    );
  });

  it('SPEC-051-03-SC02 — des options qui ont changé', () => {
    const { message, itemId } = say(
      refused('CART_ITEM_INVALID_OPTIONS', { cartItemId: 'i-1', errors: [] }),
    );
    expect(message).toContain('Les options de Poulet braisé ont changé');
    expect(itemId).toBe('i-1');
  });

  it('SPEC-051-03-SC03 — un restaurant fermé est nommé ; ouvert ou inconnu, rien', () => {
    const closed =
      'Chez Fatimé est fermé pour le moment. Votre panier est gardé : vous pourrez commander dès sa réouverture.';
    expect(say(refused('RESTAURANT_CLOSED')).message).toBe(closed);
    expect(closedCartText('Chez Fatimé', 'PAUSED')).toBe(closed);
    expect(closedCartText('Chez Fatimé', 'OPEN')).toBeNull();
    expect(closedCartText('Chez Fatimé', undefined)).toBeNull();
  });

  it('SPEC-051-03-SC04 — restaurant retiré, panier vide, coupure, autre : jamais le texte du serveur', () => {
    expect(say(refused('NOT_FOUND')).message).toBe(RESTAURANT_GONE);
    expect(say(refused('CART_EMPTY')).message).toBe('Votre panier est vide.');
    expect(say(refused('NETWORK')).message).toBe(NETWORK_MESSAGE);
    expect(say(refused('INTERNAL')).message).toBe(ORDER_FAILED);
    expect(say(new Error('boom')).message).toBe(ORDER_FAILED);
  });
});
