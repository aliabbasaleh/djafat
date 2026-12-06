import { isDishRefusal } from './dish-refusal';

/**
 * FEAT-027 (SPEC-027-05 R4): « Recommander » — an order's dishes back in the cart. The order's
 * detail keeps each dish's id and its options' ids, so nothing is matched by name.
 */

export interface ReorderClient {
  readonly orders: {
    readonly get: (orderId: string) => Promise<{
      readonly items: ReadonlyArray<{
        readonly productId: string | null;
        readonly name: string;
        readonly quantity: number;
        readonly options: ReadonlyArray<{ readonly optionId: string | null }>;
      }>;
    }>;
  };
  readonly cart: {
    readonly clear: () => Promise<unknown>;
    readonly addItem: (params: {
      productId: string;
      quantity: number;
      selectedOptionIds: readonly string[];
      replaceCart?: boolean;
    }) => Promise<unknown>;
  };
}

/**
 * Reads the order, empties the cart first when the customer agreed to replace it, then adds each
 * dish that still has its id (the first with `replaceCart`, for a cart of another restaurant). A
 * dish without id or refused by the server is named; a network failure, or an answer about the
 * session or the pace, is thrown.
 */
export async function reorder(
  client: ReorderClient,
  orderId: string,
  { replaceCart }: { replaceCart: boolean },
): Promise<{ readonly added: number; readonly missing: readonly string[] }> {
  const order = await client.orders.get(orderId);
  if (replaceCart) await client.cart.clear();
  const missing: string[] = [];
  let added = 0;
  for (const item of order.items) {
    if (!item.productId) {
      missing.push(item.name);
      continue;
    }
    try {
      await client.cart.addItem({
        productId: item.productId,
        quantity: item.quantity,
        selectedOptionIds: item.options
          .map((o) => o.optionId)
          .filter((id): id is string => typeof id === 'string'),
        ...(added === 0 ? { replaceCart: true } : {}),
      });
      added += 1;
    } catch (err) {
      if (!isDishRefusal(err)) throw err;
      missing.push(item.name);
    }
  }
  return { added, missing };
}
