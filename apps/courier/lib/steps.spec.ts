import { describe, expect, it } from 'vitest';
import { ApiClientError, type Delivery } from '@djafat/sdk';
import { formatMoney } from './format';
import {
  arrivalsOf,
  codeComplete,
  deliverErrorMessage,
  NO_ARRIVAL,
  rememberArrival,
  stepOf,
  stepView,
  WRONG_CODE,
} from './steps';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-04: one step at a time).

const fee = (minor: string) => ({ minor, currency: 'XAF' });
const context = {
  orderId: 'o1',
  orderCode: 'A1B2',
  restaurantId: 'r1',
  customerId: 'c1',
  currency: 'XAF',
  courierFee: fee('1000'),
  courierFeeInPool: false,
  pickup: { lat: 12.11, lng: 15.05 },
  dropoff: { lat: 12.13, lng: 15.06 },
  restaurantName: 'Chez Fatimé',
  restaurantAddress: 'Avenue Charles de Gaulle',
  restaurantPhone: '+235 66 00 00 01',
  dropoffLabel: 'Maison',
  dropoffAddress: 'Chagoua, Près du marché',
  dropoffPhone: '+235 66 00 00 02',
  customerIsNew: true,
  dropoffDoorHint: 'portail bleu',
  dropoffHasVoiceNote: true,
};
const delivery = (status: Delivery['status']) =>
  ({ id: 'd1', status, courierFee: fee('1000'), context }) as unknown as Delivery;

describe('SPEC-033-04 — la livraison étape par étape', () => {
  it('SPEC-033-04-SC01 — « Étape 1 sur 4 » à « Étape 4 sur 4 », selon le serveur et l’arrivée', () => {
    const shown = [
      stepView(delivery('courier_accepted'), NO_ARRIVAL),
      stepView(delivery('courier_accepted'), { restaurant: true, customer: false }),
      stepView(delivery('picked_up'), { restaurant: true, customer: false }),
      stepView(delivery('picked_up'), { restaurant: true, customer: true }),
    ];
    expect(shown.map((s) => [s?.progress, s?.title, s?.action.label])).toEqual([
      ['Étape 1 sur 4', 'Aller au restaurant', 'Je suis au restaurant'],
      ['Étape 2 sur 4', 'Récupérer la commande', 'Commande récupérée'],
      ['Étape 3 sur 4', 'Aller chez le client', 'Je suis arrivé'],
      ['Étape 4 sur 4', 'Remettre la commande', 'Confirmer la livraison'],
    ]);
    expect(shown[1]?.label).toBe('Étape 2 sur 4, Récupérer la commande');
    // R2: the server's other statuses
    // only offered, not accepted yet (FEAT-033-Q27): no step
    expect(stepOf('courier_assigned', NO_ARRIVAL)).toBeNull();
    expect(stepOf('pickup_in_progress', NO_ARRIVAL)).toBe(2);
    expect(stepOf('on_the_way', NO_ARRIVAL)).toBe(3);
    expect(stepOf('delivered', NO_ARRIVAL)).toBeNull();
    expect(stepView(delivery('cancelled'), NO_ARRIVAL)).toBeNull();
  });

  it('SPEC-033-04-SC01 (R2) — l’arrivée est gardée par le téléphone, pour chaque livraison', () => {
    expect(arrivalsOf('d-kept')).toEqual(NO_ARRIVAL);
    expect(rememberArrival('d-kept', 'restaurant')).toEqual({ restaurant: true, customer: false });
    expect(arrivalsOf('d-kept')).toEqual({ restaurant: true, customer: false });
    expect(rememberArrival('d-kept', 'customer')).toEqual({ restaurant: true, customer: true });
    expect(arrivalsOf('another')).toEqual(NO_ARRIVAL);
  });

  it('SPEC-033-04-SC02 — l’arrêt en cours : le restaurant à l’étape 1, le client à l’étape 3', () => {
    const one = stepView(delivery('courier_accepted'), NO_ARRIVAL)!;
    expect(one.stop).toEqual({
      kind: 'restaurant',
      name: 'Chez Fatimé',
      address: 'Avenue Charles de Gaulle',
      phone: '+235 66 00 00 01',
      callLabel: 'Appeler le restaurant',
    });
    expect([one.newCustomer, one.doorHint, one.voiceNote]).toEqual([
      'Nouveau client — appelez-le avant de partir',
      null,
      null,
    ]);
    expect(one.fee).toBe(formatMoney(fee('1000')));
    const three = stepView(delivery('picked_up'), NO_ARRIVAL)!;
    expect(three.stop).toEqual({
      kind: 'customer',
      name: 'Maison',
      address: 'Chagoua, Près du marché',
      phone: '+235 66 00 00 02',
      callLabel: 'Appeler le client',
    });
    expect([three.newCustomer, three.doorHint, three.voiceNote]).toEqual([
      null,
      'portail bleu',
      'Écouter la note du client',
    ]);
  });

  it('SPEC-033-04-SC04 — « Confirmer la livraison » actif au 4e chiffre ; le refus le dit', () => {
    expect(codeComplete('')).toBe(false);
    expect(codeComplete('123')).toBe(false);
    expect(codeComplete('1234')).toBe(true);
    expect(codeComplete('12a4')).toBe(false);
    expect(WRONG_CODE).toBe('Code invalide — vérifiez-le auprès du client.');
    const refused = (code: 'INVALID_PROOF' | 'PROOF_RATE_LIMITED' | 'NETWORK' | 'UNKNOWN') =>
      new ApiClientError({ status: code === 'NETWORK' ? 0 : 400, code, message: 'x' });
    // only a refused code is « Code invalide » (R4 « Erreurs »)
    expect(deliverErrorMessage(refused('INVALID_PROOF'))).toBe(
      'Code invalide — vérifiez-le auprès du client.',
    );
    expect(deliverErrorMessage(refused('PROOF_RATE_LIMITED'))).toBe(
      'Trop de codes faux : appelez DJAFAT pour terminer la livraison.',
    );
    expect(deliverErrorMessage(refused('NETWORK'))).toBe('Pas de connexion : réessayez.');
    expect(deliverErrorMessage(refused('UNKNOWN'))).toBe(
      'La livraison n’a pas pu être confirmée : réessayez.',
    );
  });
});
