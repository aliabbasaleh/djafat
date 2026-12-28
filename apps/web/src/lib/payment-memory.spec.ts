// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PaymentMethodOption } from '@djafat/sdk';
import { METHOD_AIRTEL, METHOD_CASH, METHOD_TIGO } from '@/test/fake-api';
import {
  MAX_ORDERS,
  PAYMENTS_KEY,
  cancellablePayments,
  countChange,
  forgetAllPayments,
  forgetPayments,
  markClaimed,
  orderClaim,
  orderClaimed,
  orderPayments,
  parseStore,
  paymentClaim,
  rememberWalletPayment,
  rememberedPaymentIds,
} from './payment-memory';

const AIRTEL = METHOD_AIRTEL as unknown as PaymentMethodOption;
const TIGO = METHOD_TIGO as unknown as PaymentMethodOption;
const CASH = METHOD_CASH as unknown as PaymentMethodOption;

function airtel(id: string, orderId = 'o-1') {
  return {
    id,
    providerCode: 'airtel_money',
    key: `pay-${orderId}-airtel_money`,
    request: { orderId, providerCode: 'airtel_money', methodCode: 'mobile_money' },
  };
}

function tigo(id: string, orderId = 'o-1') {
  return {
    id,
    providerCode: 'tigo_cash',
    key: `pay-${orderId}-tigo_cash`,
    request: { orderId, providerCode: 'tigo_cash', methodCode: 'mobile_money' },
  };
}

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('SPEC-045-02 R7 — la mémoire de ce navigateur', () => {
  it('SPEC-045-02 R7 — sous `djafat.payments` : le numéro, l’opérateur, la clé, la demande ; ni montant ni instruction', () => {
    rememberWalletPayment(
      AIRTEL,
      { ...airtel('p-air'), request: { ...airtel('p-air').request, payerPhone: '+23566000001' } },
      1_000,
    );
    const raw = window.localStorage.getItem(PAYMENTS_KEY) ?? '';
    expect(JSON.parse(raw)).toEqual({
      'o-1': {
        changes: 0,
        at: 1_000,
        payments: [
          {
            id: 'p-air',
            providerCode: 'airtel_money',
            key: 'pay-o-1-airtel_money',
            request: {
              orderId: 'o-1',
              providerCode: 'airtel_money',
              methodCode: 'mobile_money',
              payerPhone: '+23566000001',
            },
          },
        ],
      },
    });
    expect(raw).not.toMatch(/amount|minor|instructions|Envoyez|token/i);
  });

  it('SPEC-045-02 R7 — le dernier paiement montré est le dernier de la liste ; « J’ai payé » est gardé', () => {
    rememberWalletPayment(AIRTEL, airtel('p-air'), 1);
    rememberWalletPayment(TIGO, { ...airtel('p-tigo'), providerCode: 'tigo_cash' }, 2);
    markClaimed('o-1', 'p-air', 3);
    rememberWalletPayment(AIRTEL, airtel('p-air'), 4); // back to Airtel Money: the same payment
    const { payments, at } = orderPayments('o-1');
    expect(payments.map((p) => p.id)).toEqual(['p-tigo', 'p-air']);
    expect(payments.find((p) => p.id === 'p-air')?.claimed).toBe(true);
    expect(payments.find((p) => p.id === 'p-tigo')?.claimed).toBeUndefined();
    expect(at).toBe(4);
  });

  it('SPEC-045-02 R7 — les 20 commandes les plus récentes seulement', () => {
    for (let i = 1; i <= MAX_ORDERS + 3; i += 1) {
      rememberWalletPayment(AIRTEL, airtel(`p-${i}`, `o-${i}`), i);
    }
    const stored = Object.keys(JSON.parse(window.localStorage.getItem(PAYMENTS_KEY) ?? '{}'));
    expect(stored).toHaveLength(MAX_ORDERS);
    expect(stored).not.toContain('o-1');
    expect(stored).not.toContain('o-3');
    expect(stored).toContain('o-4');
    expect(stored).toContain(`o-${MAX_ORDERS + 3}`);
  });

  it('SPEC-045-02 R3, R5 — oublier les paiements annulés ; compter les changements', () => {
    rememberWalletPayment(AIRTEL, airtel('p-air'), 1);
    rememberWalletPayment(TIGO, { ...airtel('p-tigo'), providerCode: 'tigo_cash' }, 2);
    forgetPayments('o-1', ['p-air', 'p-tigo'], 3);
    expect(orderPayments('o-1').payments).toEqual([]);
    expect(countChange('o-1', 4)).toBe(1);
    expect(countChange('o-1', 5)).toBe(2);
    expect(orderPayments('o-1').changes).toBe(2);
    expect(orderPayments('o-2')).toEqual({ changes: 0, payments: [], at: 0 });
  });

  it('SPEC-045-02 R7 — illisible : rien n’est retrouvé, rien ne casse', () => {
    for (const raw of ['{', '[]', '"x"', 'null', '{"o-1":{"payments":[{"id":1}],"changes":-2}}']) {
      window.localStorage.setItem(PAYMENTS_KEY, raw);
      expect(orderPayments('o-1').payments).toEqual([]);
      expect(orderPayments('o-1').changes).toBe(0);
    }
    expect(parseStore(null)).toEqual({});
    expect(
      parseStore(
        JSON.stringify({
          'o-1': {
            changes: 1,
            at: 9,
            payments: [
              airtel('p-air'),
              { id: 'p-x', providerCode: 'airtel_money', key: 'k' }, // no request: dropped
            ],
          },
        }),
      )['o-1']?.payments.map((p) => p.id),
    ).toEqual(['p-air']);
  });

  it('SPEC-045-02 R7 — un stockage refusé : rien n’est gardé, rien ne casse', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => rememberWalletPayment(AIRTEL, airtel('p-air'), 1)).not.toThrow();
    expect(() => markClaimed('o-1', 'p-air')).not.toThrow();
    expect(() => forgetPayments('o-1', ['p-air'])).not.toThrow();
    expect(countChange('o-1')).toBe(1);
    expect(orderPayments('o-1').payments).toEqual([]);
  });

  it('SPEC-045-02 R6 — jamais les espèces : un moyen `collectedOnDelivery` n’est pas gardé', () => {
    rememberWalletPayment(
      CASH,
      {
        id: 'p-cash',
        providerCode: 'cash',
        key: 'pay-o-1-cash',
        request: { orderId: 'o-1', providerCode: 'cash', methodCode: 'cash_on_delivery' },
      },
      1,
    );
    expect(window.localStorage.getItem(PAYMENTS_KEY)).toBeNull();
    // Decided on capabilities, never on a provider's name.
    rememberWalletPayment(
      { ...AIRTEL, capabilities: {} } as PaymentMethodOption,
      airtel('p-unmatched'),
      2,
    );
    expect(orderPayments('o-1').payments).toEqual([]);
  });
});

// Review FEAT-045 #2: once « J'ai payé » was answered for a payment, its money was sent.
describe('SPEC-045-02 R1 — jamais un paiement déclaré payé', () => {
  it('SPEC-045-02 R1 — un paiement « J’ai payé » de la commande : la commande entière est déclarée payée', () => {
    expect(orderClaimed('o-1')).toBe(false);
    rememberWalletPayment(AIRTEL, airtel('p-air'));
    rememberWalletPayment(TIGO, tigo('p-tigo'));
    expect(orderClaimed('o-1')).toBe(false);
    markClaimed('o-1', 'p-air');
    // The one shown last (Tigo) was not claimed: the order is, all the same.
    expect(orderClaimed('o-1')).toBe(true);
    expect(orderClaimed('o-2')).toBe(false);
  });

  // FEAT-045-Q34: how « J'ai payé » was answered — the other tabs and a reload say the same.
  it('SPEC-045-02 R1, R7 — la réponse de « J’ai payé » gardée : « montant différent » jusqu’à une réponse « en attente »', () => {
    expect(orderClaim('o-1')).toBeNull();
    rememberWalletPayment(AIRTEL, airtel('p-air'), 1);
    expect(orderClaim('o-1')).toBeNull();
    markClaimed('o-1', 'p-air', 2, 'amount_mismatch');
    expect(orderClaim('o-1')).toBe('amount_mismatch');
    expect(orderClaimed('o-1')).toBe(true);
    // Read back from the storage, and kept when the payment is shown again. FEAT-045-Q35: with when
    // the answer came.
    expect(parseStore(window.localStorage.getItem(PAYMENTS_KEY))['o-1']?.payments).toEqual([
      { ...airtel('p-air'), claimed: true, mismatch: true, answeredAt: 2 },
    ]);
    rememberWalletPayment(AIRTEL, airtel('p-air'), 3);
    expect(orderClaim('o-1')).toBe('amount_mismatch');
    // « J'ai payé » again, answered « en attente »: the mismatch no longer stands.
    markClaimed('o-1', 'p-air', 4);
    expect(orderClaim('o-1')).toBe('pending');
    expect(orderPayments('o-1').payments).toEqual([
      { ...airtel('p-air'), claimed: true, answeredAt: 4 },
    ]);
    // A mismatch without « J'ai payé » is not read.
    const raw = { 'o-1': { changes: 0, at: 1, payments: [{ ...airtel('p-x'), mismatch: true }] } };
    expect(parseStore(JSON.stringify(raw))['o-1']?.payments).toEqual([airtel('p-x')]);
  });

  // FEAT-045-Q35: a payment shown again moves to the end of the list without a new answer.
  it('SPEC-045-02 R1, R7 — la réponse la plus récente de « J’ai payé » l’emporte, quel que soit l’ordre des paiements', () => {
    rememberWalletPayment(AIRTEL, airtel('p-air'), 1);
    rememberWalletPayment(TIGO, { ...airtel('p-tigo'), providerCode: 'tigo_cash' }, 2);
    markClaimed('o-1', 'p-air', 3);
    markClaimed('o-1', 'p-tigo', 4, 'amount_mismatch');
    expect(orderClaim('o-1')).toBe('amount_mismatch');
    // Airtel Money shown again (another tab, a reload): last in the list, its answer still older.
    rememberWalletPayment(AIRTEL, airtel('p-air'), 5);
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-tigo', 'p-air']);
    expect(orderClaim('o-1')).toBe('amount_mismatch');
    // A later answer for Airtel Money: it wins.
    markClaimed('o-1', 'p-air', 6);
    expect(orderClaim('o-1')).toBe('pending');
    // Airtel Money shown again keeps its answer's time: it still wins.
    rememberWalletPayment(AIRTEL, airtel('p-air'), 7);
    expect(orderPayments('o-1').payments.find((p) => p.id === 'p-air')?.answeredAt).toBe(6);
    expect(orderClaim('o-1')).toBe('pending');
    // Tigo Cash shown again: last in the list, its answer still the older one.
    rememberWalletPayment(TIGO, { ...airtel('p-tigo'), providerCode: 'tigo_cash' }, 8);
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air', 'p-tigo']);
    expect(orderClaim('o-1')).toBe('pending');
  });

  it('SPEC-045-02 R7 — une réponse gardée sans son heure compte comme la plus ancienne ; une heure sans « J’ai payé » n’est pas lue', () => {
    const store = (payments: unknown[]) =>
      window.localStorage.setItem(
        PAYMENTS_KEY,
        JSON.stringify({ 'o-1': { changes: 0, at: 1, payments } }),
      );
    store([
      { ...airtel('p-air'), claimed: true, mismatch: true, answeredAt: 2 },
      { ...airtel('p-old'), claimed: true }, // shown last, but its answer's time unknown
    ]);
    expect(orderClaim('o-1')).toBe('amount_mismatch');
    // Neither time known: the payment shown last, as before.
    store([
      { ...airtel('p-air'), claimed: true, mismatch: true },
      { ...airtel('p-old'), claimed: true },
    ]);
    expect(orderClaim('o-1')).toBe('pending');
    expect(
      parseStore(
        JSON.stringify({
          'o-1': {
            changes: 0,
            at: 1,
            payments: [
              { ...airtel('p-x'), answeredAt: 5 },
              { ...airtel('p-y'), claimed: true, answeredAt: 'soon' },
            ],
          },
        }),
      )['o-1']?.payments,
    ).toEqual([airtel('p-x'), { ...airtel('p-y'), claimed: true }]);
  });

  // FEAT-045-Q35: what the cart says when an operator is checked again — its own payment's answer.
  it('SPEC-045-02 R1 — la réponse de « J’ai payé » d’un paiement : la sienne, ou rien', () => {
    rememberWalletPayment(AIRTEL, airtel('p-air'), 1);
    rememberWalletPayment(TIGO, { ...airtel('p-tigo'), providerCode: 'tigo_cash' }, 2);
    expect(paymentClaim('o-1', 'p-air')).toBeNull();
    markClaimed('o-1', 'p-air', 3, 'amount_mismatch');
    expect(paymentClaim('o-1', 'p-air')).toBe('amount_mismatch');
    expect(paymentClaim('o-1', 'p-tigo')).toBeNull();
    markClaimed('o-1', 'p-tigo', 4);
    expect(paymentClaim('o-1', 'p-tigo')).toBe('pending');
    expect(paymentClaim('o-1', 'p-air')).toBe('amount_mismatch');
    expect(paymentClaim('o-1', 'p-unknown')).toBeNull();
    expect(paymentClaim('o-1', undefined)).toBeNull();
    expect(paymentClaim('o-2', 'p-air')).toBeNull();
  });

  it('SPEC-045-02 R1, R3 — ce que « Payer autrement » peut annuler : les paiements gardés et ceux de la page, jamais un paiement déclaré payé', () => {
    rememberWalletPayment(AIRTEL, airtel('p-air'));
    rememberWalletPayment(TIGO, tigo('p-tigo'));
    expect(cancellablePayments('o-1', ['p-tigo', 'p-page'])).toEqual(['p-air', 'p-tigo', 'p-page']);
    markClaimed('o-1', 'p-air');
    expect(cancellablePayments('o-1', ['p-air', 'p-tigo'])).toEqual(['p-tigo']);
  });

  // v3 (review FEAT-045 M3): what another tab left in the memory, read by the screens.
  it('SPEC-045-02-SC18 — les paiements gardés pour une commande ; rien quand la mémoire ne la connaît pas', () => {
    expect(rememberedPaymentIds('o-1')).toBeNull();
    rememberWalletPayment(AIRTEL, airtel('p-air'), 1);
    rememberWalletPayment(TIGO, { ...airtel('p-tigo'), providerCode: 'tigo_cash' }, 2);
    expect(rememberedPaymentIds('o-1')).toEqual(new Set(['p-air', 'p-tigo']));
    // Every payment forgotten: the order is still known, with none.
    forgetPayments('o-1', ['p-air', 'p-tigo'], 3);
    expect(rememberedPaymentIds('o-1')).toEqual(new Set());
    expect(rememberedPaymentIds('o-2')).toBeNull();
    // « Déconnexion », or a storage that refuses: nothing known at all.
    forgetAllPayments();
    expect(rememberedPaymentIds('o-1')).toBeNull();
    rememberWalletPayment(AIRTEL, airtel('p-air'), 4);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(rememberedPaymentIds('o-1')).toBeNull();
  });

  it('SPEC-045-02 R7 — à la déconnexion, tout est oublié (le numéro qui paye compris)', () => {
    rememberWalletPayment(AIRTEL, airtel('p-air'));
    rememberWalletPayment(AIRTEL, airtel('p-air-2', 'o-2'));
    forgetAllPayments();
    expect(window.localStorage.getItem(PAYMENTS_KEY)).toBeNull();
    expect(orderPayments('o-1').payments).toEqual([]);
    expect(orderPayments('o-2').payments).toEqual([]);
  });
});
