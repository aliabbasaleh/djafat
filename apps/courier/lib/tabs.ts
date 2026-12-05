import type { CourierEarnings, Delivery, DeliveryOffer } from '@djafat/sdk';
import type { IconName } from '@djafat/tokens/icons';
import { formatCountdown, formatMoney, secondsRemaining } from './format';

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

/** R6: the bar that keeps a course in view above the tabs. */
export type LiveBar =
  | {
      readonly kind: 'offer';
      readonly title: string;
      readonly restaurant: string;
      readonly place: string;
      readonly action: 'Voir';
    }
  | {
      readonly kind: 'delivery';
      readonly title: 'Livraison en cours';
      readonly restaurant: string;
      readonly place: string;
      readonly action: 'Reprendre';
    };

/**
 * Where the course goes (FEAT-026-VIS06: « Chez Fatimé → Moursal »): the delivery address, which
 * starts with the area (« Moursal, Près du marché »), else the name the customer gave it
 * (« Maison ») — the order the Accueil's offer card uses.
 */
const placeOf = (context: DeliveryOffer['context'] | undefined) =>
  context?.dropoffAddress ?? context?.dropoffLabel ?? '';

/** R6, R7: an offer whose time has not run out. */
export function offerWaiting(offer: DeliveryOffer | null, nowMs: number): boolean {
  return offer !== null && secondsRemaining(offer.expiresAt, nowMs) > 0;
}

/**
 * R6: an offer still waiting first (time presses), else the delivery in progress, else nothing —
 * and never on the Accueil, which already shows both.
 */
export function liveBar(
  tab: CourierTab,
  offer: DeliveryOffer | null,
  delivery: Delivery | null,
  nowMs: number,
): LiveBar | null {
  if (tab === 'home') return null;
  if (offer && offerWaiting(offer, nowMs)) {
    return {
      kind: 'offer',
      title: `Nouvelle course · ${formatCountdown(secondsRemaining(offer.expiresAt, nowMs))}`,
      restaurant: offer.context.restaurantName,
      place: placeOf(offer.context),
      action: 'Voir',
    };
  }
  if (delivery) {
    return {
      kind: 'delivery',
      title: 'Livraison en cours',
      restaurant: delivery.context?.restaurantName ?? '',
      place: placeOf(delivery.context),
      action: 'Reprendre',
    };
  }
  return null;
}

/** R7: the Accueil tab's name while an offer waits. */
export function homeTabLabel(waiting: boolean): string {
  return waiting ? 'Accueil, une course vous attend' : 'Accueil';
}

export interface TripLine {
  readonly id: string;
  readonly time: string;
  readonly restaurant: string;
  readonly quartier: string | null;
  readonly fee: string;
}
export interface TripDay {
  readonly heading: string;
  readonly trips: readonly TripLine[];
}

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

function dayTitle(date: Date, nowMs: number): string {
  const today = new Date(nowMs);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (dayKey(date) === dayKey(today)) return "Aujourd'hui";
  if (dayKey(date) === dayKey(yesterday)) return 'Hier';
  const long = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  return long.charAt(0).toLocaleUpperCase('fr') + long.slice(1);
}

/**
 * R3: the delivered courses by day, newest first (« Aujourd'hui », « Hier », then the date), each
 * day headed by its number of courses; each line with the time, the restaurant, the area, the fee.
 */
export function tripsByDay(items: CourierEarnings['items'], nowMs: number): readonly TripDay[] {
  const sorted = [...items].sort(
    (a, b) => new Date(b.deliveredAt).getTime() - new Date(a.deliveredAt).getTime(),
  );
  const days: Array<{ key: string; title: string; trips: TripLine[] }> = [];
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
    if (last && last.key === key) last.trips.push(line);
    else days.push({ key, title: dayTitle(date, nowMs), trips: [line] });
  }
  return days.map((day) => ({
    heading: `${day.title} · ${day.trips.length} course${day.trips.length > 1 ? 's' : ''}`,
    trips: day.trips,
  }));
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
