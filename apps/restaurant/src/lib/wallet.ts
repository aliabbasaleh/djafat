/**
 * FEAT-032 (SPEC-032-07 R2): the delivered orders of today and of this week (since Monday), at the time of the
 * restaurant's city, counted by the day of the order. Pure, except for the list it is given.
 */

import type { OwnerBalance } from '@djafat/sdk';
import { formatMoney } from './format';

export interface BalanceTile {
  readonly key: 'available' | 'pending';
  readonly title: string;
  readonly amount: string;
  readonly explain: string;
}

/** R1: « Disponible », then « En attente », each with what it means — the server's amounts, formatted, never computed. */
export function balanceTiles(balance: OwnerBalance): readonly BalanceTile[] {
  return [
    {
      key: 'available',
      title: 'Disponible',
      amount: formatMoney(balance.available),
      explain: 'Ce que DJAFAT peut vous verser aujourd’hui.',
    },
    {
      key: 'pending',
      title: 'En attente',
      amount: formatMoney(balance.pending),
      explain: 'Gagné sur des commandes livrées, pas encore réglé.',
    },
  ];
}

/** R4: no balance yet. */
export const NO_BALANCE = {
  title: 'Aucun solde pour le moment',
  message: 'Les soldes apparaissent après vos premières commandes livrées.',
} as const;

interface Dated {
  readonly placedAt: string | null;
  readonly createdAt: string;
}

/** The calendar day of an instant in a time zone, as `YYYY-MM-DD`. */
export function dayKey(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms));
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The Monday of the week of `nowMs`, in the time zone, as `YYYY-MM-DD`. */
export function weekStartKey(nowMs: number, timeZone: string): string {
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' }).format(
    new Date(nowMs),
  );
  const back = Math.max(0, WEEKDAYS.indexOf(weekday));
  const [y, m, d] = dayKey(nowMs, timeZone).split('-').map(Number) as [number, number, number];
  const monday = new Date(Date.UTC(y, m - 1, d - back));
  return monday.toISOString().slice(0, 10);
}

function orderDay(order: Dated, timeZone: string): string {
  return dayKey(Date.parse(order.placedAt ?? order.createdAt), timeZone);
}

export interface DeliveredCounts {
  readonly today: number;
  readonly week: number;
}

/** R2: the orders of today and since Monday. */
export function deliveredCounts(
  orders: readonly Dated[],
  nowMs: number,
  timeZone: string,
): DeliveredCounts {
  const today = dayKey(nowMs, timeZone);
  const monday = weekStartKey(nowMs, timeZone);
  let todayCount = 0;
  let weekCount = 0;
  for (const order of orders) {
    const day = orderDay(order, timeZone);
    if (day === today) todayCount += 1;
    if (day >= monday && day <= today) weekCount += 1;
  }
  return { today: todayCount, week: weekCount };
}

/** One page of delivered orders, the newest first (`GET /orders?status=delivered`). */
export type DeliveredPage = (
  page: number,
  limit: number,
) => Promise<{
  readonly items: readonly Dated[];
  readonly total: number;
}>;

export const DELIVERED_PAGE_SIZE = 100;

/** R2: reads pages of 100 until the first order from before Monday, then counts. */
export async function countDelivered(
  readPage: DeliveredPage,
  nowMs: number,
  timeZone: string,
): Promise<DeliveredCounts & { readonly pages: number }> {
  const monday = weekStartKey(nowMs, timeZone);
  const seen: Dated[] = [];
  let pages = 0;
  for (let page = 1; ; page += 1) {
    const result = await readPage(page, DELIVERED_PAGE_SIZE);
    pages += 1;
    seen.push(...result.items);
    const older = result.items.some((order) => orderDay(order, timeZone) < monday);
    if (older || result.items.length === 0 || page * DELIVERED_PAGE_SIZE >= result.total) break;
  }
  return { ...deliveredCounts(seen, nowMs, timeZone), pages };
}
