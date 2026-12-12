import type { DeliveryOffer } from '@djafat/sdk';
import { distanceM, formatDistance, type GeoPoint } from './geo';
import { formatCountdown, formatMoney, secondsRemaining } from './format';

/**
 * FEAT-033 (SPEC-033-02): what the full-screen offer shows — the time left (ring and words), the
 * places, the fee, the distances when the positions are known. Pure: the screen draws it.
 */

/** Under this many seconds the ring and the words turn red (R5). */
export const URGENT_SECONDS = 10;

/** The words of the offer screen (R2, R4, R5). */
export const OFFER_TEXT = {
  title: 'Nouvelle course',
  deliverTo: 'Livrer à',
  accept: 'Accepter',
  refuse: 'Refuser',
  expired: 'Offre expirée',
  newCustomer: 'Nouveau client — appelez-le avant de partir',
} as const;

/**
 * R5, FEAT-033-Q29: an offer the server still lists once its time is over is read again at this
 * pace, a bounded number of times, until the server's sweep (every 10 s) has closed it.
 */
export const EXPIRED_READ_EVERY_MS = 4_000;
export const EXPIRED_READS = 8;

export interface OfferView {
  /** « 0:26 ». */
  readonly countdown: string;
  /** The part of the ring still full, from 1 (just offered) to 0 (expired). */
  readonly fraction: number;
  readonly urgent: boolean;
  readonly expired: boolean;
  /** The time in words: « 26 secondes pour répondre », « Plus que 8 secondes », « Offre expirée ». */
  readonly timeWords: string;
  readonly restaurant: string;
  readonly restaurantAddress: string;
  /** The delivery address, else the name the customer gave it (« Maison »). */
  readonly dropoff: string;
  readonly fee: string;
  /** R2: « Nouveau client — appelez-le avant de partir », or null. */
  readonly newCustomer: string | null;
  /** « Jusqu'au restaurant ≈ 450 m », or null without the phone's position. */
  readonly toRestaurant: string | null;
  /** « Restaurant → client ≈ 2,4 km », or null without both points. */
  readonly restaurantToCustomer: string | null;
}

const seconds = (n: number) => `${n} seconde${n > 1 ? 's' : ''}`;

/** R5, SPEC-026-04 R6: an offer whose time has not run out. */
export function offerWaiting(offer: DeliveryOffer | null, nowMs: number): boolean {
  return offer !== null && secondsRemaining(offer.expiresAt, nowMs) > 0;
}

export function offerView(
  offer: DeliveryOffer,
  nowMs: number,
  position: GeoPoint | null,
): OfferView {
  const { context } = offer;
  const remaining = secondsRemaining(offer.expiresAt, nowMs);
  const expiresMs = new Date(offer.expiresAt).getTime();
  const totalMs = expiresMs - new Date(offer.offeredAt).getTime();
  const fraction = totalMs > 0 ? Math.min(1, Math.max(0, (expiresMs - nowMs) / totalMs)) : 0;
  const expired = remaining === 0;
  const urgent = !expired && remaining < URGENT_SECONDS;
  const timeWords = expired
    ? OFFER_TEXT.expired
    : urgent
      ? `Plus que ${seconds(remaining)}`
      : `${seconds(remaining)} pour répondre`;
  return {
    countdown: formatCountdown(remaining),
    fraction: expired ? 0 : fraction,
    urgent,
    expired,
    timeWords,
    restaurant: context.restaurantName,
    restaurantAddress: context.restaurantAddress ?? 'Adresse non renseignée',
    dropoff: context.dropoffAddress ?? context.dropoffLabel ?? 'Adresse non renseignée',
    fee: formatMoney(context.courierFee),
    newCustomer: context.customerIsNew === true ? OFFER_TEXT.newCustomer : null,
    toRestaurant:
      position && context.pickup
        ? `Jusqu'au restaurant ${formatDistance(distanceM(position, context.pickup))}`
        : null,
    restaurantToCustomer:
      context.pickup && context.dropoff
        ? `Restaurant → client ${formatDistance(distanceM(context.pickup, context.dropoff))}`
        : null,
  };
}

/**
 * R4: what an answer the server refused says, once the state has been read again — the offer is
 * gone (taken, withdrawn, expired), or still there and the courier can try again.
 */
export function offerFailure(
  answeredId: string,
  current: DeliveryOffer | null,
  nowMs: number,
): { readonly gone: boolean; readonly text: string } {
  const stillThere = current !== null && current.id === answeredId && offerWaiting(current, nowMs);
  return stillThere
    ? { gone: false, text: 'Pas de réponse du serveur : réessayez.' }
    : { gone: true, text: 'Cette course n’est plus disponible.' };
}
