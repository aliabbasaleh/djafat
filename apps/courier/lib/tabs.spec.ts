import { describe, expect, it } from 'vitest';
import type { Delivery } from '@djafat/sdk';
import { formatMoney } from './format';
import {
  COURIER_TABS,
  HISTORY_LIMIT,
  initialsOf,
  liveBar,
  placeOf,
  tripsByDay,
  tripsNote,
} from './tabs';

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

  // v3 (FEAT-033, SPEC-033-06 R4): each day with its number of courses and their total.
  it("SPEC-026-04-SC02 — Courses par jour : « Aujourd'hui », « 4 courses · 6 000 FCFA », puis « Hier », « 2 courses · 3 000 FCFA »", () => {
    const items = [
      trip('t1', at(5, 17, 40), 'Chez Fatimé', 'Moursal'),
      trip('t2', at(5, 14, 5), 'Le Sahel', 'Chagoua'),
      trip('t3', at(5, 12, 30), 'Chez Fatimé', null),
      trip('t4', at(5, 9, 15), 'Grill 235', 'Klemat'),
      trip('t5', at(4, 20, 10), 'Le Sahel', 'Diguel'),
      trip('t6', at(4, 13, 0), 'Grill 235', 'Moursal'),
    ];
    const days = tripsByDay(items, NOW);
    expect(days.map((day) => [day.title, day.summary])).toEqual([
      ["Aujourd'hui", `4 courses · ${formatMoney(fee('6000'))}`],
      ['Hier', `2 courses · ${formatMoney(fee('3000'))}`],
    ]);
    expect(days[0]!.trips[1]).toEqual({
      id: 't2',
      time: '14:05',
      restaurant: 'Le Sahel',
      quartier: 'Chagoua',
      fee: formatMoney(fee('1500')),
    });
    expect(days[0]!.trips[2]!.quartier).toBeNull();
    expect(tripsNote(items)).toBeNull();
  });

  it('SPEC-026-04 R3 — du plus récent au plus ancien ; au-delà d’hier, la date ; « 1 course » au singulier', () => {
    const days = tripsByDay(
      [trip('a', at(1, 10, 0), 'Grill 235', 'Klemat'), trip('b', at(5, 8, 0), 'Le Sahel', null)],
      NOW,
    );
    expect(days.map((day) => [day.title, day.summary])).toEqual([
      ["Aujourd'hui", `1 course · ${formatMoney(fee('1500'))}`],
      ['Mardi 1 décembre', `1 course · ${formatMoney(fee('1500'))}`],
    ]);
    expect(tripsByDay([], NOW)).toEqual([]);
  });

  it('SPEC-033-06-SC04 — « Aujourd’hui », « 3 courses · 3 500 FCFA », puis « Hier », « 1 course · 800 FCFA »', () => {
    const paid = (id: string, deliveredAt: string, minor: string) => ({
      ...trip(id, deliveredAt, 'Chez Fatimé', 'Chagoua'),
      fee: fee(minor),
    });
    const days = tripsByDay(
      [
        paid('a', at(5, 9, 0), '1000'),
        paid('b', at(5, 12, 0), '1000'),
        paid('c', at(5, 16, 0), '1500'),
        paid('d', at(4, 19, 0), '800'),
      ],
      NOW,
    );
    expect(days.map((day) => [day.title, day.summary])).toEqual([
      ["Aujourd'hui", `3 courses · ${formatMoney(fee('3500'))}`],
      ['Hier', `1 course · ${formatMoney(fee('800'))}`],
    ]);
    expect(days[0]!.summary).toMatch(/^3 courses · 3\s500\sFCFA$/u);
  });

  it('SPEC-033-06-SC05 — 50 courses : le jour le plus ancien sans total, « Seules les 50 dernières courses s’affichent. »', () => {
    // 48 today, 2 on the 3rd: the list is full, the 3rd may have been cut
    const items = [
      ...Array.from({ length: 48 }, (_, i) =>
        trip(`t${i}`, at(5, 8 + Math.floor(i / 6), i % 6), 'Le Sahel', null),
      ),
      trip('old1', at(3, 20, 0), 'Grill 235', null),
      trip('old2', at(3, 19, 0), 'Grill 235', null),
    ];
    expect(items).toHaveLength(HISTORY_LIMIT);
    const days = tripsByDay(items, NOW);
    expect(days.map((day) => day.summary)).toEqual([
      `48 courses · ${formatMoney(fee(String(48 * 1500)))}`,
      '2 courses affichées',
    ]);
    expect(tripsNote(items)).toBe("Seules les 50 dernières courses s'affichent.");
    expect(tripsNote(items.slice(1))).toBeNull();
  });

  it('SPEC-026-04-SC06 — une offre ne fait pas de barre : sans livraison, rien au-dessus des onglets', () => {
    // v3 (FEAT-033-Q22): the offer covers the whole screen (SPEC-033-02), the bar no longer takes it
    expect(liveBar('earnings', null)).toBeNull();
    expect(liveBar('trips', null)).toBeNull();
    expect(liveBar('profile', null)).toBeNull();
  });

  it('SPEC-026-04-SC07 — une livraison en cours : « Livraison en cours », le restaurant, « Reprendre »', () => {
    expect(liveBar('profile', delivery)).toEqual({
      kind: 'delivery',
      title: 'Livraison en cours',
      restaurant: 'Le Sahel',
      place: 'Moursal, Près du marché',
      action: 'Reprendre',
    });
  });

  it('SPEC-026-04 R6 — jamais sur l’Accueil ; rien sans livraison', () => {
    expect(liveBar('home', delivery)).toBeNull();
    expect(liveBar('trips', null)).toBeNull();
  });

  it('SPEC-026-04 R6 — sans adresse de livraison, le lieu est le nom donné à l’adresse', () => {
    const noAddress = {
      ...delivery,
      context: { ...context, restaurantName: 'Le Sahel', dropoffAddress: null },
    } as unknown as Delivery;
    expect(liveBar('trips', noAddress)).toMatchObject({ place: 'Maison' });
    expect(placeOf(undefined)).toBe('');
  });

  it('SPEC-026-04-SC04 — Profil : les lettres de l’avatar viennent du nom', () => {
    expect(initialsOf('Moussa Hassan')).toBe('MH');
    expect(initialsOf('  awa ')).toBe('A');
    expect(initialsOf('Abakar Mahamat Saleh')).toBe('AM');
    expect(initialsOf(null)).toBeNull();
    expect(initialsOf('   ')).toBeNull();
  });
});
