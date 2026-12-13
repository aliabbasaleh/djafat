import type { AdminOrderSummary, Order, OrderStatus } from '@djafat/sdk';
import { formatMoney } from './format';

/**
 * FEAT-034 (SPEC-034-02, SPEC-034-03): the Commandes page — the tabs and their counts, the words
 * of each state, the merge of a tab's states in the exact newest-first order, one line, the
 * detail panel, the cancellation. Pure: the page reads and draws.
 */

export type TabKey =
  | 'toutes'
  | 'a-payer'
  | 'nouvelles'
  | 'en-preparation'
  | 'pretes'
  | 'en-livraison'
  | 'livrees'
  | 'annulees';

export interface OrderTab {
  readonly key: TabKey;
  readonly label: string;
  /** The server's states behind the tab; none for « Toutes » (no filter). */
  readonly statuses: readonly OrderStatus[];
}

/** SPEC-034-02 R1, in this order. */
export const ORDER_TABS: readonly OrderTab[] = [
  { key: 'toutes', label: 'Toutes', statuses: [] },
  { key: 'a-payer', label: 'À payer', statuses: ['awaiting_payment'] },
  { key: 'nouvelles', label: 'Nouvelles', statuses: ['placed'] },
  { key: 'en-preparation', label: 'En préparation', statuses: ['confirmed', 'preparing'] },
  { key: 'pretes', label: 'Prêtes', statuses: ['ready'] },
  {
    key: 'en-livraison',
    label: 'En livraison',
    statuses: ['courier_assigned', 'picked_up', 'on_the_way'],
  },
  { key: 'livrees', label: 'Livrées', statuses: ['delivered'] },
  { key: 'annulees', label: 'Annulées', statuses: ['cancelled', 'rejected', 'expired'] },
];

export function tabOf(key: string | null | undefined): OrderTab {
  return ORDER_TABS.find((tab) => tab.key === key) ?? ORDER_TABS[0]!;
}

/** SPEC-034-02 R2: a state in words, never the code. */
export const ORDER_STATUS_WORDS: Readonly<Record<OrderStatus, string>> = {
  draft: 'Brouillon',
  awaiting_payment: 'À payer',
  placed: 'Nouvelle',
  confirmed: 'Acceptée',
  preparing: 'En préparation',
  ready: 'Prête',
  courier_assigned: 'Livreur trouvé',
  picked_up: 'Récupérée',
  on_the_way: 'En route',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  rejected: 'Refusée',
  expired: 'Expirée',
};

export type StatusTone = 'warning' | 'info' | 'success' | 'danger' | 'neutral';

export function statusWords(status: string): { readonly words: string; readonly tone: StatusTone } {
  const words = ORDER_STATUS_WORDS[status as OrderStatus] ?? status;
  if (status === 'awaiting_payment') return { words, tone: 'warning' };
  if (status === 'delivered') return { words, tone: 'success' };
  if (status === 'cancelled' || status === 'rejected') return { words, tone: 'danger' };
  if (status === 'expired' || status === 'draft') return { words, tone: 'neutral' };
  return { words, tone: 'info' };
}

/** SPEC-034-02 R1: a tab's count — the sum of its states' totals; unknown if one is. */
export function tabCount(totals: ReadonlyArray<number | null>): number | null {
  if (totals.some((total) => total === null)) return null;
  return totals.reduce<number>((sum, total) => sum + (total ?? 0), 0);
}

/** What has been read of one state (or of the whole list for « Toutes »). */
export interface StateReading {
  readonly items: readonly AdminOrderSummary[];
  readonly total: number;
}

/** One state's reading with the last page read (« Afficher plus » reads the next one). */
export interface PagedReading extends StateReading {
  readonly page: number;
}

/** SPEC-034-02 R5: the states of a tab that still have orders to read. */
export function statesWithMore(
  readings: Readonly<Record<string, PagedReading>>,
): readonly string[] {
  return Object.entries(readings)
    .filter(([, reading]) => reading.items.length < reading.total)
    .map(([state]) => state);
}

/**
 * SPEC-034-02 R5, SC07: the next page added to what was read. The list moves while it is read (a
 * new order shifts the pages by one): an order already read is not shown twice, and a short page
 * ends the state.
 */
export function nextReading(
  reading: PagedReading,
  page: { readonly items: readonly AdminOrderSummary[]; readonly total: number },
  pageSize: number,
): PagedReading {
  const seen = new Set(reading.items.map((order) => order.id));
  const items = [...reading.items, ...page.items.filter((order) => !seen.has(order.id))];
  return {
    items,
    total: page.items.length < pageSize ? items.length : Math.max(page.total, items.length),
    page: reading.page + 1,
  };
}

const newestFirst = (a: AdminOrderSummary, b: AdminOrderSummary) =>
  b.createdAt.localeCompare(a.createdAt) || a.code.localeCompare(b.code);

/**
 * SPEC-034-02 R5: a tab of several states, read page by page per state, shows its orders in the
 * exact newest-first order — only those at least as recent as the oldest order read of each
 * state that still has more; the rest wait for « Afficher plus ».
 */
export function mergedOrders(readings: readonly StateReading[]): {
  readonly visible: readonly AdminOrderSummary[];
  readonly hasMore: boolean;
} {
  const unfinished = readings.filter((reading) => reading.items.length < reading.total);
  let frontier: string | null = null;
  for (const reading of unfinished) {
    const oldest = reading.items.at(-1)?.createdAt;
    // a state with more to read and nothing read yet hides everything until it is read
    if (oldest === undefined) return { visible: [], hasMore: true };
    if (frontier === null || oldest > frontier) frontier = oldest;
  }
  const all = readings.flatMap((reading) => reading.items);
  const visible = (frontier === null ? all : all.filter((o) => o.createdAt >= frontier)).sort(
    newestFirst,
  );
  return { visible, hasMore: unfinished.length > 0 };
}

const NDJAMENA = 'Africa/Ndjamena';
const dayOf = (ms: number) =>
  new Date(ms).toLocaleDateString('fr-FR', {
    timeZone: NDJAMENA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

/** SPEC-034-02 R3: « 20:05 » today in N'Djamena, else « 11 déc., 17:56 ». */
export function orderTime(iso: string, nowMs: number): string {
  const at = new Date(iso).getTime();
  const time = new Date(at).toLocaleTimeString('fr-FR', {
    timeZone: NDJAMENA,
    hour: '2-digit',
    minute: '2-digit',
  });
  if (dayOf(at) === dayOf(nowMs)) return time;
  const day = new Date(at).toLocaleDateString('fr-FR', {
    timeZone: NDJAMENA,
    day: 'numeric',
    month: 'short',
  });
  return `${day}, ${time}`;
}

export interface OrderLine {
  readonly id: string;
  readonly code: string;
  readonly restaurant: string;
  readonly status: { readonly words: string; readonly tone: StatusTone };
  readonly total: string;
  readonly time: string;
}

/** SPEC-034-02 R3: one order of the list. */
export function orderLine(
  order: AdminOrderSummary,
  restaurants: ReadonlyMap<string, string>,
  nowMs: number,
): OrderLine {
  return {
    id: order.id,
    code: order.code,
    restaurant: restaurants.get(order.restaurantId) ?? 'Restaurant inconnu',
    status: statusWords(order.status),
    total: formatMoney(order.total),
    time: orderTime(order.createdAt, nowMs),
  };
}

/** SPEC-034-03 R2: the states staff may cancel from (the server's rule, ORD-01). */
export const CANCELLABLE: ReadonlySet<string> = new Set([
  'awaiting_payment',
  'placed',
  'confirmed',
  'preparing',
  'ready',
  'courier_assigned',
]);

export function canCancel(status: string): boolean {
  return CANCELLABLE.has(status);
}

/** SPEC-034-03 R2: why a reason cannot be sent yet, or null (1 to 500 characters, trimmed). */
export function cancelReasonProblem(reason: string): string | null {
  const text = reason.trim();
  if (text.length === 0) return 'Indiquez la raison.';
  if (text.length > 500) return '500 caractères au plus.';
  return null;
}

/** SPEC-034-03 R3: what a done cancellation says. */
export function cancelledMessage(code: string): string {
  return `Commande ${code} annulée. Si elle était payée, le remboursement est lancé (voir Remboursements pour les portefeuilles marchands).`;
}

export interface Person {
  readonly fullName: string | null;
  readonly phone: string;
}

export interface OrderDetail {
  readonly title: string;
  readonly status: { readonly words: string; readonly tone: StatusTone };
  readonly restaurant: string;
  /** « — » when unreadable. */
  readonly customer: string;
  /**
   * Null when no courier is on the order — always today: `GET /orders/:id` does not send the
   * courier (SPEC-034-03 v2, the owner's list); the line appears once the server sends it.
   */
  readonly courier: string | null;
  readonly dishes: ReadonlyArray<{
    readonly quantity: number;
    readonly name: string;
    readonly options: string | null;
    readonly amount: string;
  }>;
  readonly amounts: ReadonlyArray<{ readonly label: string; readonly value: string }>;
  readonly times: ReadonlyArray<{ readonly label: string; readonly value: string }>;
  readonly cancellable: boolean;
}

const personLine = (person: Person | null | undefined) =>
  person ? [person.fullName?.trim() || 'Sans nom', person.phone].join(' · ') : '—';

/** SPEC-034-03 R1, R2, R4: what the panel shows — nothing the server does not give to staff. */
export function orderDetail(
  order: Order,
  people: {
    readonly restaurant: string;
    readonly customer: Person | null;
    readonly courier: Person | null;
  },
  nowMs: number,
): OrderDetail {
  const times: Array<{ label: string; value: string }> = [
    { label: 'Créée', value: orderTime(order.createdAt, nowMs) },
  ];
  if (order.placedAt) times.push({ label: 'Passée', value: orderTime(order.placedAt, nowMs) });
  if (order.deliveredAt) {
    times.push({ label: 'Livrée', value: orderTime(order.deliveredAt, nowMs) });
  }
  if (order.status === 'awaiting_payment' && order.expiresAt) {
    times.push({ label: 'Expire', value: orderTime(order.expiresAt, nowMs) });
  }
  return {
    title: `Commande ${order.code}`,
    status: statusWords(order.status),
    restaurant: people.restaurant,
    customer: personLine(people.customer),
    courier: order.courierId ? personLine(people.courier) : null, // never sent today (v2)
    dishes: order.items.map((item) => ({
      quantity: item.quantity,
      name: item.name,
      options: item.options.length > 0 ? item.options.map((o) => o.name).join(', ') : null,
      amount: formatMoney(item.lineTotal),
    })),
    amounts: [
      { label: 'Sous-total', value: formatMoney(order.subtotal) },
      { label: 'Livraison', value: formatMoney(order.deliveryFee) },
      { label: 'Commission DJAFAT', value: formatMoney(order.commission) },
      { label: 'Part du livreur', value: formatMoney(order.courierFee) },
      { label: 'Total', value: formatMoney(order.total) },
    ],
    times,
    cancellable: canCancel(order.status),
  };
}
