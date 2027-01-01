import type { CustomerOrderSummary, OrderStatus } from '@djafat/sdk';
import { orderStatusLabel, splitOrders } from './my-orders';

/**
 * FEAT-042 (SPEC-042-02): the « Commande en cours » bar — what it says and where it leads, from the
 * customer's orders as `GET /orders/mine` returns them (the most recent first). Pure: the bar
 * component reads the list, follows the live room and decides when to read again.
 */

export type OrderBarView =
  | { readonly kind: 'one'; readonly text: string; readonly href: string }
  | { readonly kind: 'many'; readonly text: string; readonly href: '/commandes' };

/** R3 of SPEC-042-02 point 3: the list's short word, except an order to pay. */
function stepWord(status: OrderStatus): string {
  return status === 'awaiting_payment' ? 'Paiement à choisir' : orderStatusLabel(status);
}

/** SC01 to SC03, SC06: one order in progress → its step and its page; more → their number. */
export function orderBarView(items: readonly CustomerOrderSummary[]): OrderBarView | null {
  const { current } = splitOrders(items);
  const first = current[0];
  if (!first) return null;
  if (current.length === 1) {
    return {
      kind: 'one',
      text: `Commande en cours · ${stepWord(first.status)}`,
      href: `/commandes/${first.id}`,
    };
  }
  return { kind: 'many', text: `${current.length} commandes en cours`, href: '/commandes' };
}

/** R1, R5: the order whose live room the bar follows — the most recent one in progress. */
export function followedOrderId(items: readonly CustomerOrderSummary[]): string | null {
  return splitOrders(items).current[0]?.id ?? null;
}

/** The order whose own page this is (`/commandes/<id>`), or null. */
export function trackedOrderId(pathname: string): string | null {
  return /^\/commandes\/([^/]+)\/?$/.exec(pathname)?.[1] ?? null;
}

/** SC04: an order's own page (`/commandes/<id>`) shows the order itself, not the bar. */
export function isTrackingPage(pathname: string): boolean {
  return trackedOrderId(pathname) !== null;
}

/** R2: a change of page reads the list again at most every 15 s. */
export const NAVIGATION_REREAD_MS = 15_000;

/**
 * R2 (v2), SC04, SC11, SC12: does arriving on `pathname` read the list again? Not on an order's own
 * page, where the bar does not show; always when leaving one (an order was just placed or changed
 * there); otherwise at most every 15 s. `previousPath` is null on the first page.
 */
export function rereadOnNavigation(at: {
  readonly previousPath: string | null;
  readonly pathname: string;
  readonly lastReadAt: number | null;
  readonly now: number;
}): boolean {
  if (isTrackingPage(at.pathname)) return false;
  const leftTrackingPage =
    at.previousPath !== null && at.previousPath !== at.pathname && isTrackingPage(at.previousPath);
  if (leftTrackingPage) return true;
  return at.lastReadAt === null || at.now - at.lastReadAt >= NAVIGATION_REREAD_MS;
}
