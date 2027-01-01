import type { RestaurantOrderSummary } from '@djafat/sdk';
import type { ShellNotice } from '@djafat/ui';
import { stepOf, type BoardStep } from './board';

/**
 * FEAT-051 (SPEC-051-04, F-21, audit FE-21): what others did with the restaurant's orders — cancelled
 * by the customer or DJAFAT, a courier found, taken away. The server keeps no notification for a
 * restaurant (B-30: real time only): the console compares each reading of the orders with the one
 * before, and keeps the news on the device. Pure: the console's frame reads, rings and draws.
 */

export type NewsKind = 'cancelled' | 'courier' | 'picked-up';

export interface OrderNews {
  /** One per order and kind, however often it is read. */
  readonly key: string;
  readonly kind: NewsKind;
  readonly code: string;
  /** « 2 × Poulet braisé, 1 × Frites ». */
  readonly dishes: string;
  /** Cancelled: the step it left. */
  readonly from: BoardStep | null;
  /** When this console saw it (ms): the server's list does not say when. */
  readonly at: number;
  /** Shown in the bell's panel. */
  readonly read: boolean;
  /** Cancelled: « Vu » was pressed on the bar. */
  readonly seen: boolean;
}

/** An order of the board as the last reading left it. */
interface KnownOrder {
  readonly id: string;
  readonly code: string;
  readonly status: string;
  readonly dishes: string;
}

export interface NewsMemory {
  /** Null before the first reading on this device: nothing to compare with. */
  readonly board: readonly KnownOrder[] | null;
  /** The latest first. */
  readonly news: readonly OrderNews[];
}
export const NO_NEWS: NewsMemory = { board: null, news: [] };

/** R4: kept a day, and no more than fifty. */
export const NEWS_KEPT_MS = 24 * 60 * 60_000;
const NEWS_MAX = 50;

export const newsKey = (restaurantId: string) => `djafat.restaurant.news.${restaurantId}`;

export function dishesOf(order: Pick<RestaurantOrderSummary, 'items'>): string {
  return order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ');
}

const WITH_COURIER = ['courier_assigned', 'picked_up', 'on_the_way'];
const TAKEN = ['picked_up', 'on_the_way'];

/** R1: the orders known here that the board no longer holds — cancelled, delivered or refused. */
export function goneOrders(
  memory: NewsMemory,
  orders: readonly RestaurantOrderSummary[],
): readonly string[] {
  const here = new Set(orders.map((order) => order.id));
  return (memory.board ?? []).filter((order) => !here.has(order.id)).map((order) => order.id);
}

/**
 * R1, R3: the memory after a reading. `cancelled`: the ids of the cancelled orders, or null when they
 * could not be read — the orders gone are then kept aside, and looked up at the next reading.
 */
export function readBoard(
  memory: NewsMemory,
  orders: readonly RestaurantOrderSummary[],
  cancelled: ReadonlySet<string> | null,
  now: number,
): NewsMemory {
  const before = new Map((memory.board ?? []).map((order) => [order.id, order]));
  const has = new Set(memory.news.map((item) => item.key));
  const arrived: OrderNews[] = [];
  const add = (kind: NewsKind, order: KnownOrder, from: BoardStep | null) => {
    const key = `${kind}:${order.id}`;
    if (has.has(key)) return;
    const { code, dishes } = order;
    arrived.push({ key, kind, code, dishes, from, at: now, read: false, seen: false });
  };

  const board: KnownOrder[] = orders.map((order) => ({
    id: order.id,
    code: order.code,
    status: order.status,
    dishes: dishesOf(order),
  }));
  for (const order of board) {
    const was = before.get(order.id)?.status;
    if (was === undefined || was === order.status) continue;
    if (TAKEN.includes(order.status) && !TAKEN.includes(was)) add('picked-up', order, null);
    else if (WITH_COURIER.includes(order.status) && !WITH_COURIER.includes(was))
      add('courier', order, null);
  }
  const waiting: KnownOrder[] = [];
  for (const id of goneOrders(memory, orders)) {
    const order = before.get(id)!;
    if (cancelled === null) waiting.push(order);
    else if (cancelled.has(id)) add('cancelled', order, stepOf(order.status));
  }
  return {
    board: [...board, ...waiting],
    news: [...arrived, ...memory.news]
      .filter((item) => now - item.at < NEWS_KEPT_MS)
      .slice(0, NEWS_MAX),
  };
}

/** R2: the cancelled orders nobody has said « Vu » to, the latest first. */
export function unseenCancelled(memory: NewsMemory): readonly OrderNews[] {
  return memory.news.filter((item) => item.kind === 'cancelled' && !item.seen);
}

/** R2: « Vu ». */
export function markSeen(memory: NewsMemory): NewsMemory {
  return {
    ...memory,
    news: memory.news.map((item) =>
      item.kind === 'cancelled' ? { ...item, seen: true, read: true } : item,
    ),
  };
}

/** R5: the bell's panel was closed. */
export function markRead(memory: NewsMemory): NewsMemory {
  return memory.news.every((item) => item.read)
    ? memory
    : { ...memory, news: memory.news.map((item) => ({ ...item, read: true })) };
}

const FROM_WORDS: Record<BoardStep, string> = {
  new: 'Elle attendait votre réponse.',
  prep: 'Arrêtez la préparation.',
  ready: 'Elle était prête.',
  road: 'Elle était chez le livreur.',
};

/** R2: the bar's words; null without a cancelled order to say. */
export function cancelledWords(
  items: readonly OrderNews[],
): { readonly title: string; readonly detail: string } | null {
  const [latest] = items;
  if (!latest) return null;
  if (items.length === 1) {
    return {
      title: `Commande ${latest.code} annulée`,
      detail: [latest.dishes, latest.from && FROM_WORDS[latest.from]].filter(Boolean).join(' — '),
    };
  }
  return {
    title: `${items.length} commandes annulées`,
    detail: `${items.map((item) => item.code).join(', ')}. Ne les préparez plus.`,
  };
}

const TITLES: Record<NewsKind, (code: string) => string> = {
  cancelled: (code) => `Commande ${code} annulée`,
  courier: (code) => `Commande ${code} : un livreur vient la chercher`,
  'picked-up': (code) => `Commande ${code} : partie avec le livreur`,
};

export const newsTitle = (item: Pick<OrderNews, 'kind' | 'code'>) => TITLES[item.kind](item.code);

/** « à l’instant », « il y a 5 min », « il y a 2 h ». */
export function newsAge(at: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return 'à l’instant';
  return minutes < 60 ? `il y a ${minutes} min` : `il y a ${Math.floor(minutes / 60)} h`;
}

const ICONS: Record<NewsKind, ShellNotice['icon']> = {
  cancelled: 'circle-x',
  courier: 'motorbike',
  'picked-up': 'shopping-bag',
};

/** R5: the lines of the bell. */
export function newsNotices(news: readonly OrderNews[], now: number): readonly ShellNotice[] {
  return news.map((item) => ({
    id: item.key,
    icon: ICONS[item.kind],
    tone: item.kind === 'cancelled' ? 'danger' : undefined,
    title: newsTitle(item),
    detail: item.dishes || undefined,
    when: newsAge(item.at, now),
    unread: !item.read,
  }));
}

const isText = (value: unknown): value is string => typeof value === 'string';

/** What the device kept; anything unreadable is forgotten. */
export function parseNews(raw: string | null): NewsMemory {
  if (!raw) return NO_NEWS;
  try {
    const kept = JSON.parse(raw) as { board?: unknown; news?: unknown } | null;
    const board = Array.isArray(kept?.board) ? (kept.board as KnownOrder[]) : null;
    const news = Array.isArray(kept?.news) ? (kept.news as OrderNews[]) : [];
    return {
      board: board?.filter((o) => isText(o?.id) && isText(o.code) && isText(o.status)) ?? null,
      news: news.filter((n) => isText(n?.key) && n.kind in TITLES && Number.isFinite(n.at)),
    };
  } catch {
    return NO_NEWS;
  }
}
