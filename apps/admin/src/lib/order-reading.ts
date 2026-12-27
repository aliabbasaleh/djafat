import {
  ApiClientError,
  type AdminOrderDetail,
  type AdminPayment,
  type Order,
  type OrderDropoff,
  type OrderHistoryEntry,
} from '@djafat/sdk';

/**
 * FEAT-050 (SPEC-050-01): reads an order for the team's panel. The routes of `docs/40` (B-22) come
 * after this screen: until the server has them it answers 404, and the panel shows what
 * `GET /orders/:id` gives, as before.
 */
export interface OrderRead {
  readonly order: Order;
  /** Null while the server does not give them. */
  readonly dropoff: OrderDropoff | null;
  readonly history: readonly OrderHistoryEntry[] | null;
}

/** `absent`: the server has no such route yet, the panel says nothing of the payment. */
export type PaymentsRead =
  | { readonly kind: 'absent' }
  | { readonly kind: 'error' }
  | { readonly kind: 'ready'; readonly items: readonly AdminPayment[] };

export interface OrderRoutes {
  readonly adminOrder: (orderId: string) => Promise<AdminOrderDetail>;
  readonly order: (orderId: string) => Promise<Order>;
  readonly payments: (orderId: string) => Promise<{ readonly items: readonly AdminPayment[] }>;
}

const notFound = (err: unknown): boolean => err instanceof ApiClientError && err.status === 404;

export function orderReader(routes: OrderRoutes) {
  // R2: known once, until the page is loaded again: no request sent for nothing at each order.
  let noOrderRoute = false;
  let noPaymentsRoute = false;
  return {
    async order(orderId: string): Promise<OrderRead> {
      if (!noOrderRoute) {
        try {
          const order = await routes.adminOrder(orderId);
          return { order, dropoff: order.dropoff, history: order.history };
        } catch (err) {
          if (!notFound(err)) throw err;
        }
      }
      // A 404 is the route or the order: this reading, refused too, tells the order is unknown.
      const order = await routes.order(orderId);
      noOrderRoute = true;
      return { order, dropoff: null, history: null };
    },
    /** Never throws: the panel keeps the order without its payment. */
    async payments(orderId: string): Promise<PaymentsRead> {
      if (noPaymentsRoute) return { kind: 'absent' };
      try {
        const { items } = await routes.payments(orderId);
        return { kind: 'ready', items };
      } catch (err) {
        // The contract answers an unknown order with an empty list: a 404 is the route.
        if (!notFound(err)) return { kind: 'error' };
        noPaymentsRoute = true;
        return { kind: 'absent' };
      }
    },
  };
}
