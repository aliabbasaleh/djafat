import { describe, expect, it } from 'vitest';
import type { Delivery, DeliveryOffer } from '@djafat/sdk';
import { formatMoney } from './format';
import { COURIER_TABS, homeTabLabel, initialsOf, liveBar, offerWaiting, tripsByDay } from './tabs';

// Local times, so the days do not depend on the machine's time zone.
const at = (day: number, hour: number, minute: number) =>
  new Date(2026, 11, day, hour, minute).toISOString();
const NOW = new Date(2026, 11, 5, 18, 30).getTime();
const fee = (minor: string) => ({ minor, currency: 'XAF' });

const trip = (
  id: string,
  deliveredAt: string,
  restaurantName: string,
  quartier: string | null,
) => ({
  deliveryId: id,
  deliveredAt,
  restaurantName,
  quartier,
  fee: fee('1500'),
});

const context = {
  orderId: 'o1',
  orderCode: 'A1B2',
  restaurantId: 'r1',
  customerId: 'c1',
  currency: 'XAF',
  courierFee: fee('1500'),
  courierFeeInPool: false,
  pickup: null,
  dropoff: null,
  restaurantName: 'Chez Fatimé',
  restaurantAddress: 'Avenue Charles de Gaulle',
  restaurantPhone: null,
  // as the API gives them: the name the customer gave the address, and the address itself
  dropoffLabel: 'Maison',
  dropoffAddress: 'Moursal, Près du marché',
  dropoffPhone: null,
};
const offer = (secondsLeft: number): DeliveryOffer =>
  ({
    deliveryId: 'd1',
    expiresAt: new Date(NOW + secondsLeft * 1000).toISOString(),
    context,
  }) as unknown as DeliveryOffer;
const delivery = {
  id: 'd2',
  context: { ...context, restaurantName: 'Le Sahel' },
} as unknown as Delivery;

describe('tabs — les onglets de l’application livreur (FEAT-026)', () => {
  it('SPEC-026-04-SC01 — quatre onglets, dans cet ordre, avec leurs icônes', () => {
    expect(COURIER_TABS.map((tab) => [tab.name, tab.label, tab.icon])).toEqual([
      ['home', 'Accueil', 'house'],
      ['trips', 'Courses', 'route'],
      ['earnings', 'Gains', 'wallet'],
      ['profile', 'Profil', 'user-round'],
    ]);
  });

  it("SPEC-026-04-SC02 — Courses par jour : « Aujourd'hui · 4 courses » puis « Hier · 2 courses », lignes complètes", () => {
    const items = [
      trip('t1', at(5, 17, 40), 'Chez Fatimé', 'Moursal'),
      trip('t2', at(5, 14, 5), 'Le Sahel', 'Chagoua'),
      trip('t3', at(5, 12, 30), 'Chez Fatimé', null),
      trip('t4', at(5, 9, 15), 'Grill 235', 'Klemat'),
      trip('t5', at(4, 20, 10), 'Le Sahel', 'Diguel'),
      trip('t6', at(4, 13, 0), 'Grill 235', 'Moursal'),
    ];
    const days = tripsByDay(items, NOW);
    expect(days.map((day) => day.heading)).toEqual(["Aujourd'hui · 4 courses", 'Hier · 2 courses']);
    expect(days[0]!.trips[1]).toEqual({
      id: 't2',
      time: '14:05',
      restaurant: 'Le Sahel',
      quartier: 'Chagoua',
      fee: formatMoney(fee('1500')),
    });
    expect(days[0]!.trips[2]!.quartier).toBeNull();
  });

  it('SPEC-026-04 R3 — du plus récent au plus ancien ; au-delà d’hier, la date ; « 1 course » au singulier', () => {
    const days = tripsByDay(
      [trip('a', at(1, 10, 0), 'Grill 235', 'Klemat'), trip('b', at(5, 8, 0), 'Le Sahel', null)],
      NOW,
    );
    expect(days.map((day) => day.heading)).toEqual([
      "Aujourd'hui · 1 course",
      'Mardi 1 décembre · 1 course',
    ]);
    expect(tripsByDay([], NOW)).toEqual([]);
  });

  it('SPEC-026-04-SC05 — une offre en attente : « Nouvelle course · 0:30 », le restaurant, le lieu, « Voir »', () => {
    expect(liveBar('earnings', offer(30), null, NOW)).toEqual({
      kind: 'offer',
      title: 'Nouvelle course · 0:30',
      restaurant: 'Chez Fatimé',
      place: 'Moursal, Près du marché',
      action: 'Voir',
    });
    // the countdown moves on with the clock
    expect(liveBar('trips', offer(30), null, NOW + 5000)?.title).toBe('Nouvelle course · 0:25');
    expect(offerWaiting(offer(30), NOW)).toBe(true);
    expect(homeTabLabel(true)).toBe('Accueil, une course vous attend');
  });

  it("SPEC-026-04-SC06 — à « 0:01 », une seconde plus tard, la barre de l'offre et le repère disparaissent", () => {
    expect(liveBar('profile', offer(1), null, NOW)?.title).toBe('Nouvelle course · 0:01');
    expect(liveBar('profile', offer(1), null, NOW + 1000)).toBeNull();
    expect(offerWaiting(offer(1), NOW + 1000)).toBe(false);
    expect(homeTabLabel(false)).toBe('Accueil');
    expect(offerWaiting(null, NOW)).toBe(false);
  });

  it('SPEC-026-04-SC07 — une livraison en cours : « Livraison en cours », le restaurant, « Reprendre »', () => {
    expect(liveBar('profile', null, delivery, NOW)).toEqual({
      kind: 'delivery',
      title: 'Livraison en cours',
      restaurant: 'Le Sahel',
      place: 'Moursal, Près du marché',
      action: 'Reprendre',
    });
    // an expired offer leaves the delivery in view
    expect(liveBar('profile', offer(0), delivery, NOW)?.kind).toBe('delivery');
  });

  it('SPEC-026-04 R6 — jamais sur l’Accueil ; l’offre passe avant la livraison ; rien sinon', () => {
    expect(liveBar('home', offer(30), delivery, NOW)).toBeNull();
    expect(liveBar('home', null, delivery, NOW)).toBeNull();
    expect(liveBar('trips', offer(30), delivery, NOW)?.kind).toBe('offer');
    expect(liveBar('trips', null, null, NOW)).toBeNull();
  });

  it('SPEC-026-04 R6 — sans adresse de livraison, le lieu est le nom donné à l’adresse', () => {
    const noAddress = {
      ...offer(20),
      context: { ...context, dropoffAddress: null },
    } as DeliveryOffer;
    expect(liveBar('trips', noAddress, null, NOW)).toMatchObject({ place: 'Maison' });
  });

  it('SPEC-026-04-SC04 — Profil : les lettres de l’avatar viennent du nom', () => {
    expect(initialsOf('Moussa Hassan')).toBe('MH');
    expect(initialsOf('  awa ')).toBe('A');
    expect(initialsOf('Abakar Mahamat Saleh')).toBe('AM');
    expect(initialsOf(null)).toBeNull();
    expect(initialsOf('   ')).toBeNull();
  });
});
