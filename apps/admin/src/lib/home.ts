import type { AdminOrderSummary } from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import { formatMoney } from './format';
import type { PageReader } from './paging';

/**
 * FEAT-034 (SPEC-034-01): the Accueil — what waits for the team (« À traiter »), the day in
 * figures (« Aujourd'hui », N'Djamena time), the stuck events' line. Pure: the page reads and
 * draws.
 */

/** A count: `undefined` while it is not read yet, `null` when it could not be read. */
export type Count = number | null | undefined;

/** The counts of the Accueil: the menu's three, the orders', the stuck events'. */
export interface HomeCounts {
  readonly applications: Count;
  readonly refunds: Count;
  readonly payouts: Count;
  readonly newOrders: Count;
  readonly delivering: Count;
  readonly stuck: Count;
}

export interface TodoLine {
  readonly key: keyof HomeCounts;
  readonly label: string;
  /** « 3 », « — » when unreadable, « … » while not read yet. */
  readonly count: string;
  readonly zero: boolean;
  readonly href: string;
  /** The link's name, its visible label first (WCAG 2.5.3): « Demandes à vérifier : 3 ». */
  readonly a11y: string;
}

const TODO: ReadonlyArray<{
  readonly key: Exclude<keyof HomeCounts, 'stuck'>;
  readonly label: string;
  readonly href: string;
}> = [
  {
    key: 'applications',
    label: 'Demandes à vérifier',
    href: '/admin/applications',
  },
  {
    key: 'refunds',
    label: 'Remboursements à faire',
    href: '/admin/refunds',
  },
  {
    key: 'payouts',
    label: 'Versements à envoyer',
    href: '/admin/payouts',
  },
  {
    key: 'newOrders',
    label: 'Nouvelles commandes',
    href: '/admin/orders?onglet=nouvelles',
  },
  {
    key: 'delivering',
    label: 'Commandes en livraison',
    href: '/admin/orders?onglet=en-livraison',
  },
];

/**
 * R2: one line per thing that waits, only for the pages the account sees (`visibleHrefs`, the
 * menu's), with its count and its link.
 */
export function todoLines(
  counts: HomeCounts,
  visibleHrefs: ReadonlySet<string>,
): readonly TodoLine[] {
  return TODO.filter((line) => visibleHrefs.has(line.href.split('?')[0]!)).map((line) => {
    const n = counts[line.key];
    const known = n !== null && n !== undefined;
    return {
      key: line.key,
      label: line.label,
      count: known ? String(n) : n === null ? '—' : '…',
      zero: n === 0,
      href: line.href,
      a11y: `${line.label} : ${known ? n : n === null ? 'nombre inconnu' : 'lecture en cours'}`,
    };
  });
}

/** R4: the stuck events' line, only when there are some. */
export function stuckLine(stuck: Count): string | null {
  if (!stuck) return null;
  return `${stuck} événement${stuck > 1 ? 's' : ''} bloqué${stuck > 1 ? 's' : ''}`;
}

/** Midnight in N'Djamena (UTC+1, no summer time) for the day of `nowMs`, as a timestamp. */
export function ndjamenaMidnight(nowMs: number): number {
  const HOUR = 3_600_000;
  const DAY = 24 * HOUR;
  return Math.floor((nowMs + HOUR) / DAY) * DAY - HOUR;
}

/** R3: at most this many pages of 50 are read for the day (500 orders). */
export const TODAY_PAGE_SIZE = 50;
export const TODAY_MAX_PAGES = 10;

export interface TodayFigures {
  readonly placed: number;
  readonly delivered: number;
  readonly notThrough: number;
  readonly deliveredAmount: MoneyJson;
  /** True when the reading stopped at the cap: the figures are lower bounds. */
  readonly capped: boolean;
}

/**
 * R3: the day from the orders read newest first — stops at the first order created before
 * midnight in N'Djamena. `exhausted`: no page after the last one read. The amount adds up in
 * minor units (`BigInt`).
 */
export function todayFigures(
  orders: readonly AdminOrderSummary[],
  nowMs: number,
  exhausted: boolean,
): TodayFigures {
  const since = ndjamenaMidnight(nowMs);
  let placed = 0;
  let delivered = 0;
  let notThrough = 0;
  let amount = 0n;
  let currency = 'XAF';
  let reachedYesterday = false;
  // The list moves while it is read: an order met twice (pages shifted by a new one) counts once.
  const seen = new Set<string>();
  for (const order of orders) {
    if (seen.has(order.id)) continue;
    seen.add(order.id);
    if (new Date(order.createdAt).getTime() < since) {
      reachedYesterday = true;
      break;
    }
    placed += 1;
    if (order.status === 'delivered') {
      delivered += 1;
      amount += BigInt(order.total.minor);
      currency = order.total.currency;
    }
    if (order.status === 'cancelled' || order.status === 'rejected' || order.status === 'expired') {
      notThrough += 1;
    }
  }
  return {
    placed,
    delivered,
    notThrough,
    deliveredAmount: { minor: amount.toString(), currency },
    capped: !reachedYesterday && !exhausted,
  };
}

/** R3: whether one more page must be read for the day. */
export function readMoreToday(
  read: readonly AdminOrderSummary[],
  pagesRead: number,
  total: number,
  nowMs: number,
): boolean {
  if (pagesRead >= TODAY_MAX_PAGES || read.length >= total) return false;
  const oldest = read.at(-1);
  return oldest !== undefined && new Date(oldest.createdAt).getTime() >= ndjamenaMidnight(nowMs);
}

export interface TodayTile {
  readonly label: string;
  readonly value: string;
  /** FEAT-047 (SPEC-047-04 R2): a line under the value (« dont 2 en course »). */
  readonly note?: string;
}

/** R3: the four tiles; « 500 et plus » and « au moins » when the reading stopped at the cap. */
export function todayTiles(figures: TodayFigures): readonly TodayTile[] {
  const atLeast = (n: number) => (figures.capped ? `au moins ${n}` : String(n));
  return [
    {
      label: 'Commandes passées',
      value: figures.capped
        ? `${TODAY_PAGE_SIZE * TODAY_MAX_PAGES} et plus`
        : String(figures.placed),
    },
    { label: 'Livrées', value: atLeast(figures.delivered) },
    { label: 'Annulées ou refusées', value: atLeast(figures.notThrough) },
    {
      label: 'Montant livré',
      value: figures.capped
        ? `au moins ${formatMoney(figures.deliveredAmount)}`
        : formatMoney(figures.deliveredAmount),
    },
  ];
}

/**
 * FEAT-047 (SPEC-047-04 R1): the delivered amount divided by the delivered orders, to the nearest
 * franc (a half up), in whole numbers; null without a delivered order.
 */
export function averageBasket(figures: TodayFigures): MoneyJson | null {
  if (figures.delivered === 0) return null;
  const count = BigInt(figures.delivered);
  const average = (2n * BigInt(figures.deliveredAmount.minor) + count) / (2n * count);
  return { minor: average.toString(), currency: figures.deliveredAmount.currency };
}

/** SPEC-047-04 R1: « Panier moyen » — « — » without a delivered order, « environ » at the cap. */
export function basketTile(figures: TodayFigures): TodayTile {
  const average = averageBasket(figures);
  if (!average) return { label: 'Panier moyen', value: '—' };
  const money = formatMoney(average);
  return { label: 'Panier moyen', value: figures.capped ? `environ ${money}` : money };
}

/** SPEC-047-04 R2: the couriers online and those on a delivery, or where their reading stands. */
export type CouriersAtWork =
  | { readonly online: number; readonly busy: number }
  | 'loading'
  | 'error';

/** SPEC-047-04 R2: « Livreurs en ligne » — online and busy, « dont N en course » when N > 0. */
export function couriersTile(reading: CouriersAtWork): TodayTile {
  const label = 'Livreurs en ligne';
  if (reading === 'loading') return { label, value: '…' };
  const whole = (n: number) => Number.isInteger(n) && n >= 0;
  if (reading === 'error' || !whole(reading.online) || !whole(reading.busy)) {
    return { label, value: '—' };
  }
  const value = String(reading.online + reading.busy);
  return reading.busy > 0
    ? { label, value, note: `dont ${reading.busy} en course` }
    : { label, value };
}

/**
 * SPEC-047-04 R2: the two totals, read together, one courier each (only `total` is used); any
 * failure gives « error » (the other figures do not wait for it).
 */
export async function readCouriersAtWork(
  list: (params: { status: string; limit: number }) => Promise<{ readonly total: number }>,
): Promise<CouriersAtWork> {
  try {
    const [online, busy] = await Promise.all([
      list({ status: 'online', limit: 1 }),
      list({ status: 'busy', limit: 1 }),
    ]);
    return { online: online.total, busy: busy.total };
  } catch {
    return 'error';
  }
}

/**
 * R3, SC04: the day read page by page (`read`, newest first, 50 per page) up to the first order
 * before midnight, 10 pages at most. `keepGoing` stops the reading when the page is left; then
 * nothing is returned.
 */
export async function readToday(
  read: PageReader<AdminOrderSummary>,
  nowMs: number,
  keepGoing: () => boolean = () => true,
): Promise<TodayFigures | null> {
  const orders: AdminOrderSummary[] = [];
  let total = 0;
  let pages = 0;
  let ended = false;
  do {
    if (!keepGoing()) return null;
    pages += 1;
    const result = await read(pages);
    orders.push(...result.items);
    total = result.total;
    ended = result.items.length < TODAY_PAGE_SIZE;
  } while (!ended && readMoreToday(orders, pages, total, nowMs));
  return todayFigures(orders, nowMs, ended || orders.length >= total);
}
