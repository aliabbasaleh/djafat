import type { Cart } from '@djafat/sdk';

/** FEAT-027 (SPEC-027-01 R5, SPEC-027-04 R6): what the cart button and the cart bar say. */

/** A line's unit price shown: the dish's price plus its options' (display prices, `quote` decides). */
export function serverUnitMinor(item: Cart['items'][number]): bigint {
  return (
    BigInt(item.unitPrice.minor) +
    item.options.reduce((sum, option) => sum + BigInt(option.priceDelta.minor), 0n)
  );
}

/** The number of dishes and the total shown, from the account's cart (display prices, `quote` decides). */
export function serverCartSummary(cart: Cart | null): { count: number; totalMinor: bigint } {
  if (!cart) return { count: 0, totalMinor: 0n };
  let count = 0;
  let totalMinor = 0n;
  for (const item of cart.items) {
    count += item.quantity;
    totalMinor += serverUnitMinor(item) * BigInt(item.quantity);
  }
  return { count, totalMinor };
}

/** « 1 plat », « 2 plats ». */
export function dishesText(count: number): string {
  return count === 1 ? '1 plat' : `${count} plats`;
}

/** R5: the cart button's accessible name. */
export function cartLabel(count: number): string {
  return count < 1 ? 'Panier, vide' : `Panier, ${dishesText(count)}`;
}
