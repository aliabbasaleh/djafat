import { describe, expect, it } from 'vitest';
import {
  addToGuestCart,
  guestCount,
  guestSubtotalMinor,
  lineKey,
  parseGuestCart,
  removeGuestItem,
  setGuestQuantity,
  type GuestCart,
} from './guest-cart';

const FATIME = { id: 'r1', slug: 'chez-fatime', name: 'Chez Fatimé' };
const SAHEL = { id: 'r2', slug: 'le-sahel-grill', name: 'Le Sahel Grill' };
const poulet = {
  productId: 'p1',
  name: 'Poulet braisé',
  optionIds: ['o-demi'],
  optionNames: ['Demi'],
  quantity: 1,
  unitPriceMinor: '3500',
};
const frites = {
  productId: 'p2',
  name: 'Frites',
  optionIds: [],
  optionNames: [],
  quantity: 1,
  unitPriceMinor: '1000',
};
const cartOf = (r: ReturnType<typeof addToGuestCart>): GuestCart => {
  if (!('cart' in r)) throw new Error('conflict');
  return r.cart;
};

describe('guest-cart — le panier d’un visiteur (FEAT-027)', () => {
  it('SPEC-027-04-SC01 — un visiteur ajoute un plat : le restaurant, le plat, ses options', () => {
    const cart = cartOf(addToGuestCart(null, FATIME, poulet));
    expect(cart.restaurant).toEqual(FATIME);
    expect(cart.items).toEqual([poulet]);
    expect(guestCount(cart)).toBe(1);
  });

  it('SPEC-027-04-SC02 — un autre restaurant : la question, puis le remplacement si on le veut', () => {
    const cart = cartOf(addToGuestCart(null, FATIME, poulet));
    expect(addToGuestCart(cart, SAHEL, frites)).toEqual({ conflict: FATIME });
    const replaced = cartOf(addToGuestCart(cart, SAHEL, frites, { replace: true }));
    expect(replaced.restaurant).toEqual(SAHEL);
    expect(replaced.items.map((i) => i.name)).toEqual(['Frites']);
  });

  it('SPEC-027-04-SC03 — le même plat avec les mêmes options s’ajoute à sa ligne, jusqu’à 99', () => {
    let cart = cartOf(addToGuestCart(null, FATIME, frites));
    cart = cartOf(addToGuestCart(cart, FATIME, frites));
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]!.quantity).toBe(2);
    cart = cartOf(addToGuestCart(cart, FATIME, { ...frites, quantity: 120 }));
    expect(cart.items[0]!.quantity).toBe(99);
    // other options: another line
    cart = cartOf(
      addToGuestCart(cart, FATIME, { ...poulet, optionIds: ['o-entier'], optionNames: ['Entier'] }),
    );
    cart = cartOf(addToGuestCart(cart, FATIME, poulet));
    expect(cart.items).toHaveLength(3);
  });

  it('SPEC-027-04 R3 — quantité, retrait, sous-total', () => {
    let cart: GuestCart | null = cartOf(addToGuestCart(null, FATIME, poulet));
    cart = cartOf(addToGuestCart(cart, FATIME, frites));
    expect(guestSubtotalMinor(cart)).toBe(4500n);
    cart = setGuestQuantity(cart, lineKey(frites), 3);
    expect(guestSubtotalMinor(cart)).toBe(6500n);
    expect(
      setGuestQuantity(cart, lineKey(frites), 0).items.find((i) => i.name === 'Frites')!.quantity,
    ).toBe(1);
    cart = removeGuestItem(cart, lineKey(poulet));
    expect(cart?.items.map((i) => i.name)).toEqual(['Frites']);
    expect(removeGuestItem(cart!, lineKey(frites))).toBeNull();
  });

  it('SPEC-027-04 « Erreurs et cas limites » — un panier abîmé est ignoré', () => {
    const good = JSON.stringify(cartOf(addToGuestCart(null, FATIME, poulet)));
    expect(parseGuestCart(good)?.items).toHaveLength(1);
    expect(parseGuestCart(null)).toBeNull();
    expect(parseGuestCart('{oops')).toBeNull();
    expect(
      parseGuestCart(JSON.stringify({ restaurant: FATIME, items: [{ productId: 'p1' }] })),
    ).toBeNull();
    expect(parseGuestCart(JSON.stringify({ restaurant: FATIME, items: [] }))).toBeNull();
  });
});
