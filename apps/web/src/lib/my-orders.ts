import { ORDER_TERMINAL_STATUSES } from '@djafat/types';
import type { CustomerOrderSummary, OrderStatus } from '@djafat/sdk';

/** FEAT-027 (SPEC-027-05): « Mes commandes » — which orders are in progress, and their words. */

const FINAL = new Set<string>(ORDER_TERMINAL_STATUSES);

/** R1: in progress (not final, not a draft) first, then the past ones; each keeps its order. */
export function splitOrders(items: readonly CustomerOrderSummary[]): {
  readonly current: CustomerOrderSummary[];
  readonly past: CustomerOrderSummary[];
} {
  const visible = items.filter((o) => o.status !== 'draft');
  return {
    current: visible.filter((o) => !FINAL.has(o.status)),
    past: visible.filter((o) => FINAL.has(o.status)),
  };
}

const LABELS: Readonly<Record<OrderStatus, string>> = {
  draft: 'Brouillon',
  awaiting_payment: 'À payer',
  placed: 'Commande reçue',
  confirmed: 'Acceptée',
  preparing: 'En préparation',
  ready: 'Prête',
  courier_assigned: 'Livreur trouvé',
  picked_up: 'En route',
  on_the_way: 'En route',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  rejected: 'Refusée',
  expired: 'Expirée',
};

/** R2, R3: an order's state, in short. */
export function orderStatusLabel(status: OrderStatus): string {
  return LABELS[status] ?? status;
}

/** R2: « 1× Poulet braisé, 2× Frites ». */
export function dishesLine(items: CustomerOrderSummary['items']): string {
  return items.map((item) => `${item.quantity}× ${item.name}`).join(', ');
}

/** R2: « 5 déc. ». */
export function orderDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
