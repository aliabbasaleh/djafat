import { describe, expect, it } from 'vitest';
import type { CourierProfile, Delivery } from '@djafat/sdk';
import { formatMoney } from './format';
import { ApiClientError } from '@djafat/sdk';
import {
  afterFailedRead,
  homeView,
  inProgress,
  isNetworkCut,
  reportsPosition,
  stateAfterFailedRead,
  switchTarget,
} from './home';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-01: the Accueil).

const fee = (minor: string) => ({ minor, currency: 'XAF' });
const profile = (status: CourierProfile['status']): CourierProfile => ({
  userId: 'u1',
  status,
  activeDeliveryId: null,
  lastLocationAt: null,
});
const today = { amount: fee('3000'), count: 3 };
const delivery = {
  id: 'd1',
  status: 'courier_accepted',
  context: {
    restaurantName: 'Chez Fatimé',
    dropoffLabel: 'Maison',
    dropoffAddress: 'Chagoua, Près du marché',
  },
} as unknown as Delivery;

describe('SPEC-033-01 — l’Accueil', () => {
  it('SPEC-033-01-SC01 — hors ligne : l’interrupteur éteint et actif, la phrase, les deux tuiles', () => {
    const view = homeView(profile('offline'), null, today);
    expect([view.switchOn, view.switchEnabled, view.switchLabel]).toEqual([
      false,
      true,
      'Hors ligne',
    ]);
    expect(view.waiting).toEqual({
      title: null,
      text: 'Passez en ligne pour recevoir des courses.',
    });
    expect(view.tiles).toEqual({
      count: { label: "Courses aujourd'hui", value: '3' },
      amount: { label: "Gains aujourd'hui", value: formatMoney(fee('3000')) },
    });
    expect(switchTarget(view)).toBe('online');
    expect(view.delivery).toBeNull();
  });

  // SPEC-033-01-SC02 (v2, FEAT-046: the app keeps the screen on itself, SPEC-046-04 R5)
  it('SPEC-033-01-SC02, SPEC-046-04-SC06 — en ligne, en attente : « En attente de commandes », l’écran reste allumé, « 3 », « 3 000 FCFA »', () => {
    const view = homeView(profile('online'), null, today);
    expect([view.switchOn, view.switchEnabled, view.switchLabel]).toEqual([true, true, 'En ligne']);
    expect(view.waiting).toEqual({
      title: 'En attente de commandes',
      text: "L'écran reste allumé tant que vous êtes en ligne : l'application sonne quand une course arrive.",
    });
    expect([view.tiles.count.label, view.tiles.count.value]).toEqual(["Courses aujourd'hui", '3']);
    expect(view.tiles.amount.label).toBe("Gains aujourd'hui");
    expect(view.tiles.amount.value).toMatch(/^3\s000\sFCFA$/u);
    expect(switchTarget(view)).toBe('offline');
    // the day could not be read: « — »
    const unread = homeView(profile('online'), null, null).tiles;
    expect([unread.count.value, unread.amount.value]).toEqual(['—', '—']);
  });

  it('SPEC-033-01-SC03 — la livraison en cours d’abord ; l’interrupteur allumé, inactif, avec sa phrase', () => {
    const view = homeView(profile('busy'), delivery, today);
    expect(view.delivery).toEqual({
      title: 'Livraison en cours',
      route: 'Chez Fatimé → Chagoua, Près du marché',
      action: 'Reprendre la course',
    });
    expect([view.switchOn, view.switchEnabled, view.switchNote]).toEqual([
      true,
      false,
      'Terminez la livraison pour passer hors ligne.',
    ]);
    expect(view.waiting).toBeNull();
  });

  it('SPEC-033-01 R4 — une course seulement proposée (`courier_assigned`) n’est pas encore en cours', () => {
    const offered = { ...delivery, id: 'd0', status: 'courier_assigned' } as Delivery;
    expect(inProgress([offered])).toBeNull();
    expect(inProgress([offered, delivery])).toBe(delivery);
    expect(inProgress([])).toBeNull();
  });

  it('SPEC-033-01 R4 — `busy` sans livraison acceptée (offre en attente ou qui se termine) : l’interrupteur attend', () => {
    const view = homeView(profile('busy'), null, today);
    expect([view.switchOn, view.switchEnabled, view.switchNote]).toEqual([
      true,
      false,
      'La dernière offre se termine : patientez quelques secondes.',
    ]);
    expect(view.delivery).toBeNull();
  });

  it('FEAT-033-Q29 — la position part en ligne et tant que le serveur tient le livreur `busy`', () => {
    const statuses: Array<CourierProfile['status'] | undefined> = [
      'online',
      'busy',
      'offline',
      'suspended',
      undefined,
    ];
    expect(statuses.map((status) => reportsPosition(status))).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
  });

  it('SPEC-033-01-SC04 — suspendu : l’interrupteur éteint et inactif, « Compte suspendu : contactez DJAFAT. »', () => {
    const view = homeView(profile('suspended'), null, today);
    expect([view.switchOn, view.switchEnabled, view.switchNote]).toEqual([
      false,
      false,
      'Compte suspendu : contactez DJAFAT.',
    ]);
    expect(view.waiting).toBeNull();
  });
});

describe('SPEC-046-05 — a read without network keeps what was read', () => {
  const cut = new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' });
  const serverError = new ApiClientError({ status: 500, code: 'INTERNAL', message: 'Boom' });

  it('SPEC-046-05-SC02 — the data read: a read with no answer keeps them, « prêt »', () => {
    expect(stateAfterFailedRead('ready', cut)).toBe('ready');
  });

  it('SPEC-046-05-SC02 — an error the server answered, or the very first read without network: the error screen', () => {
    expect(stateAfterFailedRead('ready', serverError)).toBe('error');
    expect(stateAfterFailedRead('loading', cut)).toBe('error');
    expect(stateAfterFailedRead('error', cut)).toBe('error');
  });

  it('SPEC-046-05-SC01 — the day’s tiles and the cash held: the last figures kept when a read gets no answer, « — » when the server answered an error', () => {
    // The tiles as read before the cut, then read again without network.
    const kept = afterFailedRead(today, cut);
    expect(homeView(profile('online'), null, kept).tiles).toEqual({
      count: { label: "Courses aujourd'hui", value: '3' },
      amount: { label: "Gains aujourd'hui", value: formatMoney(fee('3000')) },
    });
    expect(homeView(profile('online'), null, afterFailedRead(today, serverError)).tiles).toEqual({
      count: { label: "Courses aujourd'hui", value: '—' },
      amount: { label: "Gains aujourd'hui", value: '—' },
    });
    // The cash held: the same rule (SPEC-035-04: unread, no band).
    const cash = { held: fee('12000') };
    expect(afterFailedRead(cash, cut)).toBe(cash);
    expect(afterFailedRead(cash, serverError)).toBeNull();
    // Nothing read yet: still nothing.
    expect(afterFailedRead(null, cut)).toBeNull();
  });

  it('SPEC-046-05 R1 — only no answer at all is the network; a refusal is an answer', () => {
    expect(isNetworkCut(cut)).toBe(true);
    expect(isNetworkCut(serverError)).toBe(false);
    expect(isNetworkCut(new Error('Failed to fetch'))).toBe(false);
  });
});
