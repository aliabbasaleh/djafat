import type { RestaurantAvailabilityStatus } from '@djafat/sdk';
import { isDishRefusal } from './dish-refusal';

/**
 * FEAT-027 (SPEC-027-05 R4): « Recommander » — an order's dishes back in the cart. The order's
 * detail keeps each dish's id and its options' ids, so nothing is matched by name.
 *
 * FEAT-043 (SPEC-043-02): « Mes commandes » and the home page first check each dish in the public
 * catalogue (`planReorder`), before any question and any request that changes the cart; only then
 * is the cart filled (`applyReorder`). When nothing can go back, the cart is never touched.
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

/** SPEC-043-02 point 1: what `GET /products/:id` says of a dish — enough to know it is still offered. */
interface OfferedProduct {
  readonly isAvailable: boolean;
  readonly optionGroups: ReadonlyArray<{
    readonly options: ReadonlyArray<{ readonly id: string; readonly isAvailable: boolean }>;
  }>;
}

export interface CheckingReorderClient extends ReorderClient {
  readonly catalog: { readonly getProduct: (productId: string) => Promise<OfferedProduct> };
}

/** One line of the order: offered (it can go back as it was) or gone (it is named at the cart). */
export type PlannedLine =
  | {
      readonly kind: 'offered';
      readonly name: string;
      readonly productId: string;
      readonly quantity: number;
      readonly selectedOptionIds: readonly string[];
    }
  | { readonly kind: 'gone'; readonly name: string };

/** The order's lines, in its order. */
export interface ReorderPlan {
  readonly lines: readonly PlannedLine[];
}

type OrderLine = Awaited<ReturnType<ReorderClient['orders']['get']>>['items'][number];

function optionIds(line: OrderLine): string[] {
  return line.options.map((o) => o.optionId).filter((id): id is string => typeof id === 'string');
}

function offeredLine(line: OrderLine & { readonly productId: string }): PlannedLine {
  return {
    kind: 'offered',
    name: line.name,
    productId: line.productId,
    quantity: line.quantity,
    selectedOptionIds: optionIds(line),
  };
}

/** Still offered: available, and every option chosen then still exists and is available. */
function stillOffered(product: OfferedProduct, selectedOptionIds: readonly string[]): boolean {
  if (!product.isAvailable) return false;
  const available = new Set(
    product.optionGroups.flatMap((group) =>
      group.options.filter((option) => option.isAvailable).map((option) => option.id),
    ),
  );
  return selectedOptionIds.every((id) => available.has(id));
}

/**
 * SPEC-043-02 point 1: reads the order, then each of its dishes in the public catalogue (once per
 * distinct dish, in parallel). Reads only — the cart is not touched. A dish without id, refused by
 * the catalogue (a 4xx about the dish) or no longer offered as ordered is `gone`. A network
 * failure, or an answer about the session or the pace, is thrown (R5): nothing is named wrongly.
 */
export async function planReorder(
  client: CheckingReorderClient,
  orderId: string,
): Promise<ReorderPlan> {
  const order = await client.orders.get(orderId);
  const ids = [
    ...new Set(order.items.map((line) => line.productId).filter((id): id is string => id !== null)),
  ];
  const products = new Map(
    await Promise.all(
      ids.map(async (id): Promise<readonly [string, OfferedProduct | null]> => {
        try {
          return [id, await client.catalog.getProduct(id)];
        } catch (err) {
          if (!isDishRefusal(err)) throw err;
          return [id, null];
        }
      }),
    ),
  );
  return {
    lines: order.items.map((line): PlannedLine => {
      const product = line.productId ? products.get(line.productId) : null;
      // An option without id cannot be checked: the dish never goes back without it (point 1).
      const unreadOption = line.options.some((option) => typeof option.optionId !== 'string');
      if (!line.productId || !product || unreadOption || !stillOffered(product, optionIds(line))) {
        return { kind: 'gone', name: line.name };
      }
      return offeredLine({ ...line, productId: line.productId });
    }),
  };
}

/** SPEC-043-02 point 2: nothing can go back — no question, and the cart stays as it is. */
export function nothingToReorder(plan: ReorderPlan): boolean {
  return plan.lines.every((line) => line.kind === 'gone');
}

/**
 * SPEC-043-02 point 3: empties the cart first when the customer agreed to replace it, then adds
 * each offered dish (the first with `replaceCart`, for a cart of another restaurant). The dishes
 * left aside — gone at the check, or refused by the server all the same — are named in the order's
 * order. A network failure, or an answer about the session or the pace, is thrown.
 */
export async function applyReorder(
  client: ReorderClient,
  plan: ReorderPlan,
  { replaceCart }: { replaceCart: boolean },
): Promise<{ readonly added: number; readonly missing: readonly string[] }> {
  if (replaceCart) await client.cart.clear();
  const missing: string[] = [];
  let added = 0;
  for (const line of plan.lines) {
    if (line.kind === 'gone') {
      missing.push(line.name);
      continue;
    }
    try {
      await client.cart.addItem({
        productId: line.productId,
        quantity: line.quantity,
        selectedOptionIds: line.selectedOptionIds,
        ...(added === 0 ? { replaceCart: true } : {}),
      });
      added += 1;
    } catch (err) {
      if (!isDishRefusal(err)) throw err;
      missing.push(line.name);
    }
  }
  return { added, missing };
}

/**
 * FEAT-027's single step, kept for « Le délai de paiement est passé » (FEAT-028, SPEC-028-02 R9),
 * where the cart is never emptied first: reads the order and adds each dish that still has its id;
 * the server names those it refuses.
 */
export async function reorder(
  client: ReorderClient,
  orderId: string,
  { replaceCart }: { replaceCart: boolean },
): Promise<{ readonly added: number; readonly missing: readonly string[] }> {
  const order = await client.orders.get(orderId);
  const plan: ReorderPlan = {
    lines: order.items.map(
      (line): PlannedLine =>
        line.productId
          ? offeredLine({ ...line, productId: line.productId })
          : { kind: 'gone', name: line.name },
    ),
  };
  return applyReorder(client, plan, { replaceCart });
}

/**
 * SPEC-043-02 points 4 to 6: what a past order offers, from its restaurant in the public list —
 * open: « Recommander »; there but not open (closed, paused, unavailable): « Fermé pour le
 * moment »; absent: nothing. The list not read (yet, or at all): the button stays, as before.
 */
export function reorderOffer(
  availabilityById: Readonly<Record<string, RestaurantAvailabilityStatus>> | null,
  restaurantId: string,
): 'reorder' | 'closed' | 'none' {
  if (!availabilityById) return 'reorder';
  const availability = availabilityById[restaurantId];
  if (availability === undefined) return 'none';
  return availability === 'OPEN' ? 'reorder' : 'closed';
}
