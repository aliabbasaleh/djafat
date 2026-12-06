/**
 * FEAT-027 (SPEC-027-04): a visitor's cart, kept in the browser until they sign in. It holds
 * choices and the price shown, never a price that counts: the server works out every amount once
 * the cart is the account's (`quote`). One restaurant at a time, like the server's cart.
 */

export const GUEST_CART_KEY = 'djafat.cart.guest';
/** The add-to-cart form's own limit (`ProductOptionsForm.tsx`, `MAX_QUANTITY`). */
export const MAX_GUEST_QUANTITY = 99;

export interface GuestCartRestaurant {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
}
export interface GuestCartItem {
  readonly productId: string;
  readonly name: string;
  readonly optionIds: readonly string[];
  readonly optionNames: readonly string[];
  readonly quantity: number;
  /** Display only, in minor units (bigint as a string). */
  readonly unitPriceMinor: string;
}
export interface GuestCart {
  readonly restaurant: GuestCartRestaurant;
  readonly items: readonly GuestCartItem[];
}

/** One line per dish and set of options. */
export function lineKey(item: Pick<GuestCartItem, 'productId' | 'optionIds'>): string {
  return `${item.productId}|${[...item.optionIds].sort().join(',')}`;
}

const clamp = (quantity: number) => Math.min(MAX_GUEST_QUANTITY, Math.max(1, Math.floor(quantity)));

/**
 * R1, R2: adds a dish. Another restaurant's dish is refused (`conflict`) unless `replace`, which
 * empties the cart first.
 */
export function addToGuestCart(
  cart: GuestCart | null,
  restaurant: GuestCartRestaurant,
  item: GuestCartItem,
  { replace = false }: { replace?: boolean } = {},
): { readonly cart: GuestCart } | { readonly conflict: GuestCartRestaurant } {
  if (cart && cart.restaurant.id !== restaurant.id && !replace)
    return { conflict: cart.restaurant };
  const items = cart && cart.restaurant.id === restaurant.id && !replace ? cart.items : [];
  const key = lineKey(item);
  const existing = items.find((line) => lineKey(line) === key);
  const next = existing
    ? items.map((line) =>
        line === existing ? { ...line, quantity: clamp(line.quantity + item.quantity) } : line,
      )
    : [...items, { ...item, quantity: clamp(item.quantity) }];
  return { cart: { restaurant, items: next } };
}

/** R3: a line's quantity, from 1 to 99. */
export function setGuestQuantity(cart: GuestCart, key: string, quantity: number): GuestCart {
  return {
    ...cart,
    items: cart.items.map((line) =>
      lineKey(line) === key ? { ...line, quantity: clamp(quantity) } : line,
    ),
  };
}

/** R3: removes a line; an empty cart is no cart. */
export function removeGuestItem(cart: GuestCart, key: string): GuestCart | null {
  const items = cart.items.filter((line) => lineKey(line) !== key);
  return items.length === 0 ? null : { ...cart, items };
}

/** The number of dishes (the quantities added up). */
export function guestCount(cart: GuestCart | null): number {
  return cart ? cart.items.reduce((sum, line) => sum + line.quantity, 0) : 0;
}

/** R3: the subtotal shown, in minor units. */
export function guestSubtotalMinor(cart: GuestCart | null): bigint {
  return cart
    ? cart.items.reduce(
        (sum, line) => sum + BigInt(line.unitPriceMinor) * BigInt(line.quantity),
        0n,
      )
    : 0n;
}

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;
const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === 'string');

/** « Erreurs et cas limites »: a cart that cannot be read is no cart. */
export function parseGuestCart(raw: string | null): GuestCart | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const cart = value as { restaurant?: Record<string, unknown>; items?: unknown };
  const r = cart?.restaurant;
  if (!r || !isText(r['id']) || !isText(r['slug']) || !isText(r['name'])) return null;
  if (!Array.isArray(cart.items) || cart.items.length === 0) return null;
  const items: GuestCartItem[] = [];
  for (const raw of cart.items as Array<Record<string, unknown>>) {
    const quantity = raw?.['quantity'];
    if (
      !isText(raw?.['productId']) ||
      !isText(raw['name']) ||
      !isTextList(raw['optionIds']) ||
      !isTextList(raw['optionNames']) ||
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_GUEST_QUANTITY ||
      typeof raw['unitPriceMinor'] !== 'string' ||
      !/^\d+$/.test(raw['unitPriceMinor'])
    ) {
      return null;
    }
    items.push({
      productId: raw['productId'],
      name: raw['name'],
      optionIds: raw['optionIds'],
      optionNames: raw['optionNames'],
      quantity,
      unitPriceMinor: raw['unitPriceMinor'],
    });
  }
  return { restaurant: { id: r['id'], slug: r['slug'], name: r['name'] }, items };
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Whether the browser can keep a visitor's cart (a strict private window may refuse). */
export function guestCartAvailable(): boolean {
  const store = storage();
  if (!store) return false;
  try {
    store.setItem(`${GUEST_CART_KEY}.probe`, '1');
    store.removeItem(`${GUEST_CART_KEY}.probe`);
    return true;
  } catch {
    return false;
  }
}

/** The visitor's cart; a damaged one is erased. */
export function readGuestCart(): GuestCart | null {
  const store = storage();
  if (!store) return null;
  const raw = store.getItem(GUEST_CART_KEY);
  const cart = parseGuestCart(raw);
  if (raw && !cart) store.removeItem(GUEST_CART_KEY);
  return cart;
}

/** Keeps (or erases, with `null`) the visitor's cart and tells the page's cart readers. */
export function writeGuestCart(cart: GuestCart | null): boolean {
  const store = storage();
  if (!store) return false;
  try {
    if (cart) store.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    else store.removeItem(GUEST_CART_KEY);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event('djafat:cart-changed'));
  return true;
}
