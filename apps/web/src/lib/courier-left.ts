import type { CustomerOrderSummary } from '@djafat/sdk';

/**
 * FEAT-051 (SPEC-051-05, F-11): « Le livreur est parti avec votre commande » — said once, when a read
 * of the customer's orders finds one on the road that was not at the read before. The server sends
 * the event to the order's live room (B-46: no kept notification); the « Commande en cours » bar
 * already reads the list again on it. Pure, apart from the event the bar sends to the page.
 */

const ON_THE_ROAD = ['picked_up', 'on_the_way'];

/**
 * The orders the courier left with between two reads; none at the first one. `watched`: the orders
 * whose own page was open meanwhile — it said so itself.
 */
export function courierLeft(
  before: readonly CustomerOrderSummary[] | null,
  now: readonly CustomerOrderSummary[],
  watched: ReadonlySet<string>,
): readonly string[] {
  if (!before) return [];
  const was = new Map(before.map((order) => [order.id, order.status as string]));
  return now
    .filter((order) => {
      const status = was.get(order.id);
      return (
        status !== undefined &&
        !ON_THE_ROAD.includes(status) &&
        ON_THE_ROAD.includes(order.status) &&
        !watched.has(order.id)
      );
    })
    .map((order) => order.id);
}

const COURIER_LEFT = 'djafat:courier-left';

export function announceCourierLeft(orderId: string): void {
  window.dispatchEvent(new CustomEvent(COURIER_LEFT, { detail: orderId }));
}

export function onCourierLeft(listener: (orderId: string) => void): () => void {
  const hear = (event: Event) => {
    const orderId: unknown = (event as CustomEvent<unknown>).detail;
    if (typeof orderId === 'string') listener(orderId);
  };
  window.addEventListener(COURIER_LEFT, hear);
  return () => window.removeEventListener(COURIER_LEFT, hear);
}
