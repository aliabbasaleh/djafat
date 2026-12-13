import type { CourierEarnings, Delivery, DeliveryOffer } from '@djafat/sdk';
import type { IconName } from '@djafat/tokens/icons';
import { formatMoney } from './format';

/**
 * FEAT-026 (SPEC-026-04): what the courier app's tabs show — pure, so it is tested without a
 * phone. The screens and the bar draw it.
 */

export type CourierTab = 'home' | 'trips' | 'earnings' | 'profile';

/** R1: house, route, wallet, person. */
export const COURIER_TABS: ReadonlyArray<{
  readonly name: CourierTab;
  readonly label: string;
  readonly icon: IconName;
}> = [
  { name: 'home', label: 'Accueil', icon: 'house' },
  { name: 'trips', label: 'Courses', icon: 'route' },
  { name: 'earnings', label: 'Gains', icon: 'wallet' },
  { name: 'profile', label: 'Profil', icon: 'user-round' },
];

/** R6: the bar that keeps the delivery in progress in view above the tabs. */
export interface LiveBar {
  readonly kind: 'delivery';
  readonly title: 'Livraison en cours';
  readonly restaurant: string;
  readonly place: string;
  readonly action: 'Reprendre';
}

/**
 * Where the course goes (FEAT-026-VIS06: « Chez Fatimé → Moursal »): the delivery address, which
 * starts with the area (« Moursal, Près du marché »), else the name the customer gave it
 * (« Maison ») — the order the offer and the Accueil use too.
 */
export const placeOf = (context: DeliveryOffer['context'] | undefined): string =>
  context?.dropoffAddress ?? context?.dropoffLabel ?? '';

/**
 * R6 (SPEC-026-04 v3): the delivery in progress, never on the Accueil, which already shows it. An
 * offer makes no bar: it covers the whole screen (SPEC-033-02, FEAT-033-Q22).
 */
export function liveBar(tab: CourierTab, delivery: Delivery | null): LiveBar | null {
  if (tab === 'home' || !delivery) return null;
  return {
    kind: 'delivery',
    title: 'Livraison en cours',
    restaurant: delivery.context?.restaurantName ?? '',
    place: placeOf(delivery.context),
    action: 'Reprendre',
  };
}

export interface TripLine {
  readonly id: string;
  readonly time: string;
  readonly restaurant: string;
  readonly quartier: string | null;
  readonly fee: string;
}
export interface TripDay {
  readonly key: string;
  /** « Aujourd'hui », « Hier », or the date (« Vendredi 11 décembre »). */
  readonly title: string;
  /** « 3 courses · 3 500 FCFA »; « 2 courses affichées » for a day the list may have cut. */
  readonly summary: string;
  readonly trips: readonly TripLine[];
}

/**
 * The server sends the last 50 delivered courses (`HISTORY_LIMIT`,
 * `apps/api/src/modules/deliveries/courier-earnings.service.ts`): a full list may cut its oldest
 * day (SPEC-033-06 R5, FEAT-033-Q23).
 */
export const HISTORY_LIMIT = 50;

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

function dayTitle(date: Date, nowMs: number): string {
  const today = new Date(nowMs);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (dayKey(date) === dayKey(today)) return "Aujourd'hui";
  if (dayKey(date) === dayKey(yesterday)) return 'Hier';
  const long = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return long.charAt(0).toLocaleUpperCase('fr') + long.slice(1);
}

const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

/**
 * SPEC-026-04 R3, SPEC-033-06 R4, R5: the delivered courses by day, newest first (« Aujourd'hui »,
 * « Hier », then the date), each day with its number of courses and their total — added up in
 * minor units (`BigInt`), never in floating point; each line with the time, the restaurant, the
 * area, the fee. The oldest day of a full list shows its courses without a total.
 */
export function tripsByDay(items: CourierEarnings['items'], nowMs: number): readonly TripDay[] {
  const sorted = [...items].sort(
    (a, b) => new Date(b.deliveredAt).getTime() - new Date(a.deliveredAt).getTime(),
  );
  const days: Array<{
    key: string;
    title: string;
    trips: TripLine[];
    total: bigint;
    currency: string;
  }> = [];
  for (const item of sorted) {
    const date = new Date(item.deliveredAt);
    const key = dayKey(date);
    const line: TripLine = {
      id: item.deliveryId,
      time: date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      restaurant: item.restaurantName,
      quartier: item.quartier,
      fee: formatMoney(item.fee),
    };
    const last = days.at(-1);
    if (last && last.key === key) {
      last.trips.push(line);
      last.total += BigInt(item.fee.minor);
    } else {
      days.push({
        key,
        title: dayTitle(date, nowMs),
        trips: [line],
        total: BigInt(item.fee.minor),
        currency: item.fee.currency,
      });
    }
  }
  const full = items.length >= HISTORY_LIMIT;
  return days.map((day, index) => {
    const count = day.trips.length;
    const cut = full && index === days.length - 1;
    return {
      key: day.key,
      title: day.title,
      summary: cut
        ? `${plural(count, 'course')} affichée${count > 1 ? 's' : ''}`
        : `${plural(count, 'course')} · ${formatMoney({ minor: day.total.toString(), currency: day.currency })}`,
      trips: day.trips,
    };
  });
}

/** SPEC-033-06 R5: the line that ends a full list. */
export function tripsNote(items: CourierEarnings['items']): string | null {
  return items.length >= HISTORY_LIMIT
    ? `Seules les ${HISTORY_LIMIT} dernières courses s'affichent.`
    : null;
}

/** R5: the avatar's letters — the first of up to two words of the name; none without a name. */
export function initialsOf(name: string | null | undefined): string | null {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toLocaleUpperCase('fr');
}
