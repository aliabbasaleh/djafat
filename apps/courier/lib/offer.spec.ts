import { describe, expect, it } from 'vitest';
import type { DeliveryOffer } from '@djafat/sdk';
import { formatMoney } from './format';
import { distanceM, formatDistance, type GeoPoint } from './geo';
import { OFFER_TEXT, offerFailure, offerView, offerWaiting } from './offer';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-02: the full-screen offer).

const NOW = Date.UTC(2026, 11, 12, 11, 30, 0);
const fee = (minor: string) => ({ minor, currency: 'XAF' });

/** A point `metres` north of `from` — along a meridian the distance is exact. */
const north = (from: GeoPoint, metres: number): GeoPoint => ({
  lat: from.lat + (metres / 6_371_000) * (180 / Math.PI),
  lng: from.lng,
});

const RESTAURANT: GeoPoint = { lat: 12.11, lng: 15.05 };

function offer(over: Partial<DeliveryOffer['context']> = {}, offeredAgoS = 4, forS = 30) {
  return {
    id: 'o1',
    deliveryId: 'd1',
    status: 'offered',
    offeredAt: new Date(NOW - offeredAgoS * 1000).toISOString(),
    expiresAt: new Date(NOW - offeredAgoS * 1000 + forS * 1000).toISOString(),
    context: {
      orderId: 'o1',
      orderCode: 'A1B2',
      restaurantId: 'r1',
      customerId: 'c1',
      currency: 'XAF',
      courierFee: fee('1000'),
      courierFeeInPool: false,
      amountToCollect: null,
      doorTransferDeclared: false,
      pickup: null,
      dropoff: null,
      restaurantName: 'Chez Fatimé',
      restaurantAddress: 'Avenue Charles de Gaulle',
      restaurantPhone: null,
      dropoffLabel: 'Maison',
      dropoffAddress: 'Chagoua, Près du marché',
      dropoffPhone: null,
      ...over,
    },
  } satisfies DeliveryOffer;
}

describe('SPEC-033-02 — l’offre en plein écran', () => {
  it('SPEC-033-02-SC01 — « 0:26 », l’anneau aux 26/30, le restaurant, « Livrer à » l’adresse, le gain', () => {
    const view = offerView(offer(), NOW, null);
    expect([OFFER_TEXT.title, OFFER_TEXT.deliverTo, OFFER_TEXT.accept, OFFER_TEXT.refuse]).toEqual([
      'Nouvelle course',
      'Livrer à',
      'Accepter',
      'Refuser',
    ]);
    expect(view.countdown).toBe('0:26');
    expect(view.fraction).toBeCloseTo(26 / 30, 5);
    expect(view.timeWords).toBe('26 secondes pour répondre');
    expect(view.restaurant).toBe('Chez Fatimé');
    expect(view.restaurantAddress).toBe('Avenue Charles de Gaulle');
    expect(view.dropoff).toBe('Chagoua, Près du marché');
    expect(view.fee).toBe(formatMoney(fee('1000')));
    expect(view.fee).toMatch(/^1\s000\sFCFA$/u);
    expect(view.expired).toBe(false);
    expect(view.urgent).toBe(false);
    // without an address, the name the customer gave it
    expect(offerView(offer({ dropoffAddress: null }), NOW, null).dropoff).toBe('Maison');
  });

  it('SPEC-033-02-SC02 — « Jusqu’au restaurant ≈ 450 m » et « Restaurant → client ≈ 2,4 km » ; sans position, sans ligne', () => {
    const located = offer({ pickup: RESTAURANT, dropoff: north(RESTAURANT, 2400) });
    const phone = north(RESTAURANT, -450);
    const view = offerView(located, NOW, phone);
    expect(view.toRestaurant).toBe("Jusqu'au restaurant ≈ 450 m");
    expect(view.restaurantToCustomer).toBe('Restaurant → client ≈ 2,4 km');
    // no position of the phone: the first line does not appear
    expect(offerView(located, NOW, null).toRestaurant).toBeNull();
    expect(offerView(located, NOW, null).restaurantToCustomer).toBe('Restaurant → client ≈ 2,4 km');
    // no coordinates of the customer: the second line does not appear either
    const noDropoff = offerView(offer({ pickup: RESTAURANT }), NOW, phone);
    expect(noDropoff.restaurantToCustomer).toBeNull();
    expect(noDropoff.toRestaurant).toBe("Jusqu'au restaurant ≈ 450 m");
  });

  it('SPEC-033-02-SC02 (R3) — en ligne droite : mètres arrondis à 50 sous 1 km, puis kilomètres au dixième', () => {
    expect(distanceM(RESTAURANT, north(RESTAURANT, 2400))).toBeCloseTo(2400, 3);
    expect(formatDistance(450)).toBe('≈ 450 m');
    expect(formatDistance(472)).toBe('≈ 450 m');
    expect(formatDistance(10)).toBe('≈ 50 m');
    expect(formatDistance(980)).toBe('≈ 1 km');
    expect(formatDistance(2440)).toBe('≈ 2,4 km');
    expect(formatDistance(3000)).toBe('≈ 3 km');
  });

  it('SPEC-033-02-SC03 — normale à 12 s ; rouge et « Plus que 8 secondes » à 8 s ; « Offre expirée » à 0', () => {
    const at12 = offerView(offer({}, 18, 30), NOW, null);
    expect([at12.urgent, at12.timeWords]).toEqual([false, '12 secondes pour répondre']);
    const at8 = offerView(offer({}, 22, 30), NOW, null);
    expect([at8.urgent, at8.timeWords, at8.countdown]).toEqual([
      true,
      'Plus que 8 secondes',
      '0:08',
    ]);
    const at0 = offerView(offer({}, 30, 30), NOW, null);
    expect([at0.expired, at0.urgent, at0.timeWords, at0.fraction]).toEqual([
      true,
      false,
      'Offre expirée',
      0,
    ]);
    expect(offerWaiting(offer({}, 30, 30), NOW)).toBe(false);
    expect(offerWaiting(offer(), NOW)).toBe(true);
    expect(offerWaiting(null, NOW)).toBe(false);
  });

  it('SPEC-033-02-SC04 — un premier client : « Nouveau client — appelez-le avant de partir »', () => {
    expect(offerView(offer({ customerIsNew: true }), NOW, null).newCustomer).toBe(
      'Nouveau client — appelez-le avant de partir',
    );
    expect(offerView(offer(), NOW, null).newCustomer).toBeNull();
  });

  it('SPEC-033-02 R4 — une réponse refusée : « plus disponible » si l’offre a disparu, sinon réessayer', () => {
    const shown = offer();
    expect(offerFailure(shown.id, null, NOW)).toEqual({
      gone: true,
      text: 'Cette course n’est plus disponible.',
    });
    // still listed but its time is over: gone for the courier
    expect(offerFailure(shown.id, offer({}, 30, 30), NOW).gone).toBe(true);
    // still there and waiting: try again
    expect(offerFailure(shown.id, shown, NOW)).toEqual({
      gone: false,
      text: 'Pas de réponse du serveur : réessayez.',
    });
    // another offer arrived meanwhile: the answered one is gone
    expect(offerFailure('o0', shown, NOW).gone).toBe(true);
  });
});
