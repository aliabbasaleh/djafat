import { describe, expect, it } from 'vitest';
import type { PaymentMethodOption } from '@djafat/sdk';
import {
  firstOperator,
  mobileMoneyHint,
  nextStep,
  offlinePaymentFor,
  parseMemory,
  paymentKey,
  rememberPayment,
  secondsLeft,
  timeLeftText,
} from './checkout';

const CASH: PaymentMethodOption = {
  providerCode: 'cash',
  methodCode: 'cash_on_delivery',
  displayName: 'Espèces',
  capabilities: { collectedOnDelivery: true },
};
const AIRTEL: PaymentMethodOption = {
  providerCode: 'airtel_money',
  methodCode: 'mobile_money',
  displayName: 'Airtel Money',
  capabilities: { matchedByTransferReceipt: true },
};
const TIGO: PaymentMethodOption = {
  providerCode: 'tigo_cash',
  methodCode: 'mobile_money',
  displayName: 'Tigo Cash',
  capabilities: { matchedByTransferReceipt: true },
};
/** The development provider: never offered by the checkout. */
const MOCK: PaymentMethodOption = {
  providerCode: 'mock',
  methodCode: 'mobile_money',
  displayName: 'Mock Payment (dev)',
  capabilities: {},
};

describe('SPEC-028-01 — le choix de paiement avant « Commander »', () => {
  it('SPEC-028-01-SC03 — le dernier moyen est coché ; la première fois, les espèces ; une mémoire abîmée vaut la première fois', () => {
    expect(parseMemory(null)).toEqual({ payment: 'cash' });
    expect(parseMemory('{"payment":"mobile_money","operator":"tigo_cash"}')).toEqual({
      payment: 'mobile_money',
      operator: 'tigo_cash',
    });
    expect(parseMemory('{"payment":"carte"}')).toEqual({ payment: 'cash' });
    expect(parseMemory('pas du json')).toEqual({ payment: 'cash' });
  });

  it('SPEC-028-01 R3 — « Mobile money » nomme les opérateurs vus à la dernière commande, sinon « Votre opérateur mobile »', () => {
    expect(mobileMoneyHint({ payment: 'cash', operators: ['Airtel Money', 'Tigo Cash'] })).toBe(
      'Airtel Money, Tigo Cash — vous payez tout de suite, au numéro DJAFAT',
    );
    expect(mobileMoneyHint({ payment: 'cash' })).toBe(
      'Votre opérateur mobile — vous payez tout de suite, au numéro DJAFAT',
    );
  });
});

describe('SPEC-028-02 — après « Commander »', () => {
  it('SPEC-028-02-SC01 — espèces choisies et proposées : payer en espèces', () => {
    expect(nextStep('cash', [CASH, AIRTEL, TIGO, MOCK])).toEqual({
      kind: 'pay-cash',
      method: CASH,
    });
  });

  it('SPEC-028-02-SC02 — mobile money choisi : l’étape du mobile money, avec les opérateurs de la commande (sans le moyen de test)', () => {
    expect(nextStep('mobile_money', [CASH, AIRTEL, TIGO, MOCK])).toEqual({
      kind: 'mobile-money',
      wallets: [AIRTEL, TIGO],
      cashRefused: false,
      cash: CASH,
    });
  });

  it('SPEC-028-02-SC05 — espèces refusées (absentes des moyens de la commande) : le mobile money', () => {
    expect(nextStep('cash', [AIRTEL, TIGO, MOCK])).toEqual({
      kind: 'mobile-money',
      wallets: [AIRTEL, TIGO],
      cashRefused: true,
      cash: null,
    });
  });

  it('SPEC-028-02-SC06 — pas de mobile money : les espèces si elles sont permises ; aucun moyen sinon', () => {
    expect(nextStep('mobile_money', [CASH, MOCK])).toEqual({ kind: 'no-mobile-money', cash: CASH });
    expect(nextStep('mobile_money', [MOCK])).toEqual({ kind: 'no-method' });
    expect(nextStep('cash', [])).toEqual({ kind: 'no-method' });
  });

  it('SPEC-028-02 R3 — l’opérateur coché : celui de la dernière fois s’il est proposé, sinon le premier', () => {
    expect(firstOperator([AIRTEL, TIGO], 'tigo_cash')).toBe(TIGO);
    expect(firstOperator([AIRTEL, TIGO], 'moov_money')).toBe(AIRTEL);
    expect(firstOperator([AIRTEL, TIGO], undefined)).toBe(AIRTEL);
    expect(firstOperator([], 'tigo_cash')).toBeNull();
  });

  it('SPEC-028-02-SC04 — une clé par commande et par opérateur : revenir à un opérateur reprend le même paiement', () => {
    expect(paymentKey('o-1', 'airtel_money')).toBe('pay-o-1-airtel_money');
    expect(paymentKey('o-1', 'airtel_money')).toBe(paymentKey('o-1', 'airtel_money'));
    expect(paymentKey('o-1', 'tigo_cash')).not.toBe(paymentKey('o-1', 'airtel_money'));
  });

  it('SPEC-045-02 R5 — après n changements, une clé neuve par opérateur ; sans changement, la clé d’avant', () => {
    expect(paymentKey('o-1', 'airtel_money', 0)).toBe('pay-o-1-airtel_money');
    expect(paymentKey('o-1', 'airtel_money', 1)).toBe('pay-o-1-airtel_money-1');
    expect(paymentKey('o-1', 'airtel_money', 2)).toBe('pay-o-1-airtel_money-2');
    expect(paymentKey('o-1', 'cash')).toBe('pay-o-1-cash');
  });

  it('SPEC-028-02 R3 — le temps qui reste avant `expiresAt`, l’horloge du téléphone corrigée ; jamais négatif', () => {
    const created = '2026-12-06T12:00:00.000Z';
    const expires = '2026-12-06T12:15:00.000Z';
    const phoneAhead = 30_000; // the phone's clock is 30 s ahead of the server's
    const skew = Date.parse(created) - (Date.parse(created) + phoneAhead);
    const now = Date.parse(created) + phoneAhead + 8_000; // 8 s after the order, on the phone's clock
    expect(secondsLeft(expires, now, skew)).toBe(892);
    expect(timeLeftText(892)).toBe('Il reste 14:52 pour payer');
    expect(timeLeftText(5)).toBe('Il reste 0:05 pour payer');
    expect(secondsLeft(expires, Date.parse(expires) + 60_000, 0)).toBe(0);
  });

  it('SPEC-028-02 R10 — la mémoire devient le moyen du dernier paiement lancé, et garde les opérateurs vus', () => {
    const seen = ['Airtel Money', 'Tigo Cash'];
    expect(rememberPayment({ payment: 'cash' }, 'mobile_money', 'tigo_cash', seen)).toEqual({
      payment: 'mobile_money',
      operator: 'tigo_cash',
      operators: seen,
    });
    expect(
      rememberPayment(
        { payment: 'mobile_money', operator: 'tigo_cash', operators: seen },
        'cash',
        undefined,
        seen,
      ),
    ).toEqual({ payment: 'cash', operator: 'tigo_cash', operators: seen });
  });

  it('SPEC-028-02 R11 — le panneau hors ligne coche le moyen choisi : espèces → espèces, mobile money → Airtel Money', () => {
    expect(offlinePaymentFor('cash')).toBe('cash');
    expect(offlinePaymentFor('mobile_money')).toBe('airtel');
  });
});
