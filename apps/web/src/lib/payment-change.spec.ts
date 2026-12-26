// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, type PaymentMethodOption } from '@djafat/sdk';
import { METHOD_AIRTEL, METHOD_CASH, METHOD_TIGO, fakeApi, resetFakeApi } from '@/test/fake-api';
import {
  CASH_REFUSED,
  CHANGE_FAILED,
  CLAIM_REFUSED,
  PAYMENT_FAILED,
  cancelKey,
  changePaymentMethod,
  claimFailure,
  newKey,
  paymentStartFailure,
  stoppedChange,
  type ChangeFailed,
} from './payment-change';
import { orderPayments, rememberWalletPayment } from './payment-memory';

vi.mock('./api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const METHODS = [METHOD_CASH, METHOD_AIRTEL, METHOD_TIGO];
const key = (id: string) => cancelKey(id, 'a-1');

function answer(id: string, status: string) {
  return { status: 'created', payment: { id, orderId: 'o-1', status } };
}
const refused = (status: number, code: ApiClientError['code'], message = 'Server says no') =>
  new ApiClientError({ status, code, message });
const network = () => new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE });

beforeEach(() => {
  resetFakeApi();
  window.localStorage.clear();
  fakeApi.payments.methodsForOrder.mockResolvedValue(METHODS);
  fakeApi.payments.cancel.mockImplementation((_key: string, id: string) =>
    Promise.resolve(answer(id, 'cancelled')),
  );
});
afterEach(() => window.localStorage.clear());

describe('SPEC-045-02 R3 — relire les moyens, puis annuler l’un après l’autre', () => {
  it('SPEC-045-02 R3 — les moyens d’abord ; chaque annulation attend la précédente ; chacun une fois', async () => {
    const order: string[] = [];
    fakeApi.payments.methodsForOrder.mockImplementation(() => {
      order.push('methods');
      return Promise.resolve(METHODS);
    });
    let releaseFirst: () => void = () => {};
    fakeApi.payments.cancel.mockImplementation(
      (_key: string, id: string) =>
        new Promise((resolve) => {
          order.push(`cancel ${id}`);
          const done = () => resolve(answer(id, 'cancelled'));
          if (id === 'p-air') releaseFirst = done;
          else done();
        }),
    );
    const running = changePaymentMethod('o-1', ['p-air', 'p-tigo', 'p-air'], key);
    await vi.waitFor(() => expect(order).toEqual(['methods', 'cancel p-air']));
    releaseFirst();
    const outcome = await running;
    expect(order).toEqual(['methods', 'cancel p-air', 'cancel p-tigo']);
    expect(outcome).toEqual({ kind: 'ready', methods: METHODS, cancelled: ['p-air', 'p-tigo'] });
    expect(fakeApi.payments.cancel.mock.calls).toEqual([
      ['cancel-p-air-a-1', 'p-air'],
      ['cancel-p-tigo-a-1', 'p-tigo'],
    ]);
  });

  it('SPEC-045-02 R5 — une clé `cancel-<paiement>-<action>`', () => {
    expect(cancelKey('p-air', '3f1c')).toBe('cancel-p-air-3f1c');
    expect(cancelKey('p-air', '3f1c')).not.toBe(cancelKey('p-tigo', '3f1c'));
  });

  // Review FEAT-045 #10: `crypto.randomUUID` exists only on HTTPS pages; `getRandomValues` everywhere.
  it('SPEC-045-02 R5 — une clé neuve : 32 caractères hexadécimaux, tirés au hasard, sans `randomUUID`', () => {
    const uuid = vi.spyOn(crypto, 'randomUUID');
    expect(newKey(() => Uint8Array.from({ length: 16 }, (_, i) => i * 17))).toBe(
      '00112233445566778899aabbccddeeff',
    );
    const a = newKey();
    const b = newKey();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(b).not.toBe(a);
    expect(uuid).not.toHaveBeenCalled();
  });
});

describe('SPEC-045-02 R4 — chaque réponse d’annulation', () => {
  it('SPEC-045-02 R4 — 200 `succeeded`, ou 409 `PAYMENT_ALREADY_COMPLETED` : payé, rien d’autre n’est annulé', async () => {
    fakeApi.payments.cancel.mockResolvedValueOnce(answer('p-air', 'succeeded'));
    expect(await changePaymentMethod('o-1', ['p-air', 'p-tigo'], key)).toEqual({ kind: 'paid' });
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);

    fakeApi.payments.cancel.mockReset();
    fakeApi.payments.cancel.mockRejectedValueOnce(refused(409, 'PAYMENT_ALREADY_COMPLETED'));
    expect(await changePaymentMethod('o-1', ['p-air', 'p-tigo'], key)).toEqual({ kind: 'paid' });
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
  });

  it('SPEC-045-02 R4 — 200 `expired` : le délai est passé', async () => {
    fakeApi.payments.cancel.mockResolvedValueOnce(answer('p-air', 'expired'));
    expect(await changePaymentMethod('o-1', ['p-air', 'p-tigo'], key)).toEqual({
      kind: 'expired',
    });
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
  });

  it('SPEC-045-02 R4 — 409 `PAYMENT_INVALID_STATE` ou 404 : ce paiement n’attend plus, le suivant', async () => {
    fakeApi.payments.cancel
      .mockRejectedValueOnce(refused(409, 'PAYMENT_INVALID_STATE'))
      .mockRejectedValueOnce(refused(404, 'PROVIDER_UNAVAILABLE'));
    expect(await changePaymentMethod('o-1', ['p-air', 'p-tigo', 'p-old'], key)).toEqual({
      kind: 'ready',
      methods: METHODS,
      cancelled: ['p-air', 'p-tigo', 'p-old'],
    });
  });

  // v3 (review FEAT-045 2.3): a failure also says what was read and sent before the stop.
  it('SPEC-045-02 R4, R10 — pas de réseau, ou une autre erreur : tout s’arrête, en français', async () => {
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    expect(await changePaymentMethod('o-1', ['p-air', 'p-tigo'], key)).toEqual({
      kind: 'failed',
      message: NETWORK_MESSAGE,
      methods: METHODS,
      cancelled: [],
      unsure: 'p-air',
    });
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);

    fakeApi.payments.cancel.mockRejectedValueOnce(refused(500, 'INTERNAL', 'Internal'));
    expect(await changePaymentMethod('o-1', ['p-air'], key)).toEqual({
      kind: 'failed',
      message: CHANGE_FAILED,
      methods: METHODS,
      cancelled: [],
      unsure: 'p-air',
    });
    fakeApi.payments.cancel.mockRejectedValueOnce(new TypeError('boom'));
    expect(await changePaymentMethod('o-1', ['p-air'], key)).toEqual({
      kind: 'failed',
      message: CHANGE_FAILED,
      methods: METHODS,
      cancelled: [],
      unsure: 'p-air',
    });
  });

  it('SPEC-045-02 R4, R10 — les moyens illisibles : rien n’est annulé', async () => {
    fakeApi.payments.methodsForOrder.mockRejectedValueOnce(network());
    expect(await changePaymentMethod('o-1', ['p-air'], key)).toEqual({
      kind: 'failed',
      message: NETWORK_MESSAGE,
      methods: null,
      cancelled: [],
      unsure: null,
    });
    fakeApi.payments.methodsForOrder.mockRejectedValueOnce(refused(500, 'INTERNAL'));
    expect(await changePaymentMethod('o-1', ['p-air'], key)).toEqual({
      kind: 'failed',
      message: CHANGE_FAILED,
      methods: null,
      cancelled: [],
      unsure: null,
    });
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  it('SPEC-045-02-SC16 — arrêté en route : les moyens lus, ce qui est déjà annulé, l’annulation sans réponse claire', async () => {
    // p-air cancelled, p-old no longer waiting, then no answer for p-tigo: p-new is never sent.
    fakeApi.payments.cancel
      .mockResolvedValueOnce(answer('p-air', 'cancelled'))
      .mockRejectedValueOnce(refused(409, 'PAYMENT_INVALID_STATE'))
      .mockRejectedValueOnce(network());
    expect(await changePaymentMethod('o-1', ['p-air', 'p-old', 'p-tigo', 'p-new'], key)).toEqual({
      kind: 'failed',
      message: NETWORK_MESSAGE,
      methods: METHODS,
      cancelled: ['p-air', 'p-old'],
      unsure: 'p-tigo',
    });
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(3);

    // A server error is no clear answer either.
    fakeApi.payments.cancel.mockReset();
    fakeApi.payments.cancel
      .mockResolvedValueOnce(answer('p-air', 'cancelled'))
      .mockRejectedValueOnce(refused(503, 'INTERNAL', 'Service unavailable'));
    expect(await changePaymentMethod('o-1', ['p-air', 'p-tigo'], key)).toEqual({
      kind: 'failed',
      message: CHANGE_FAILED,
      methods: METHODS,
      cancelled: ['p-air'],
      unsure: 'p-tigo',
    });
  });

  it('SPEC-045-02-SC16 — les essais d’une même action : ce qui est parti s’additionne, une annulation répondue le reste', () => {
    const failed = (
      cancelled: string[],
      unsure: string | null,
      methods: PaymentMethodOption[] | null = METHODS as unknown as PaymentMethodOption[],
    ): ChangeFailed => ({ kind: 'failed', message: NETWORK_MESSAGE, methods, cancelled, unsure });
    // The methods unreadable: nothing was sent, nothing to take up when the window closes.
    expect(stoppedChange(null, failed([], null, null))).toBeNull();
    const first = stoppedChange(null, failed([], 'p-air'));
    expect(first).toEqual({ methods: METHODS, cancelled: [], unsure: ['p-air'] });
    // The same keys again: p-air answered this time, then no answer for p-tigo.
    const second = stoppedChange(first, failed(['p-air'], 'p-tigo'));
    expect(second).toEqual({ methods: METHODS, cancelled: ['p-air'], unsure: ['p-tigo'] });
    // Then the methods unreadable: what was sent before is still there.
    expect(stoppedChange(second, failed([], null, null))).toEqual(second);
    // Answered once, it stays cancelled when a later try gets no answer for it.
    expect(stoppedChange(second, failed([], 'p-air'))).toEqual(second);
  });

  it('SPEC-045-02 R4 — la commande n’est plus à payer pendant la relecture : relue, payée ou expirée', async () => {
    for (const [status, kind] of [
      ['expired', 'expired'],
      ['placed', 'paid'],
    ] as const) {
      fakeApi.payments.methodsForOrder.mockRejectedValueOnce(
        refused(409, 'ORDER_INVALID_TRANSITION'),
      );
      fakeApi.orders.get.mockResolvedValueOnce({ id: 'o-1', status });
      expect(await changePaymentMethod('o-1', ['p-air'], key)).toEqual({ kind });
    }
    // Still awaiting payment, or unreadable: the French failure. v3 (review FEAT-045 2.3): nothing
    // read, nothing sent.
    fakeApi.payments.methodsForOrder.mockRejectedValueOnce(
      refused(409, 'ORDER_INVALID_TRANSITION'),
    );
    fakeApi.orders.get.mockResolvedValueOnce({ id: 'o-1', status: 'awaiting_payment' });
    expect(await changePaymentMethod('o-1', ['p-air'], key)).toEqual({
      kind: 'failed',
      message: CHANGE_FAILED,
      methods: null,
      cancelled: [],
      unsure: null,
    });
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });
});

describe('SPEC-045-02 R10 — un nouveau paiement refusé, toujours en français', () => {
  it('SPEC-045-02 R10 — réseau, `COD_LIMIT`, autre erreur', async () => {
    expect(await paymentStartFailure('o-1', network())).toEqual({
      kind: 'failed',
      message: NETWORK_MESSAGE,
    });
    expect(
      await paymentStartFailure('o-1', refused(409, 'COD_LIMIT', 'Cash on delivery limit')),
    ).toEqual({ kind: 'failed', message: CASH_REFUSED });
    expect(await paymentStartFailure('o-1', refused(500, 'INTERNAL'))).toEqual({
      kind: 'failed',
      message: PAYMENT_FAILED,
    });
    expect(await paymentStartFailure('o-1', new Error('boom'))).toEqual({
      kind: 'failed',
      message: PAYMENT_FAILED,
    });
  });

  // v3: the payment cancelled meanwhile (another tab, the order's page) answers 409 to « J'ai payé ».
  it('SPEC-045-02 R10 — « J’ai payé » refusé, le paiement n’attend plus : en français, jamais le texte du serveur', () => {
    expect(
      claimFailure(
        refused(
          409,
          'PAYMENT_INVALID_STATE',
          'Only a pending mobile money payment can be matched to a transfer.',
        ),
      ),
    ).toBe(CLAIM_REFUSED);
    expect(CLAIM_REFUSED).toBe(
      'Ce paiement n’attend plus de transfert. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.',
    );
    expect(claimFailure(network())).toBe(NETWORK_MESSAGE);
    expect(claimFailure(new Error('boom'))).toBe('Vérification impossible pour le moment.');
  });

  it('SPEC-045-02 R10 — `ORDER_INVALID_TRANSITION` : la commande relue (payée, expirée)', async () => {
    fakeApi.orders.get.mockResolvedValueOnce({ id: 'o-1', status: 'confirmed' });
    expect(await paymentStartFailure('o-1', refused(409, 'ORDER_INVALID_TRANSITION'))).toEqual({
      kind: 'paid',
    });
    fakeApi.orders.get.mockResolvedValueOnce({ id: 'o-1', status: 'expired' });
    expect(await paymentStartFailure('o-1', refused(409, 'ORDER_INVALID_TRANSITION'))).toEqual({
      kind: 'expired',
    });
    fakeApi.orders.get.mockRejectedValueOnce(network());
    expect(await paymentStartFailure('o-1', refused(409, 'ORDER_INVALID_TRANSITION'))).toEqual({
      kind: 'failed',
      message: PAYMENT_FAILED,
    });
  });
});

describe('SPEC-045-02-SC06 — un paiement en espèces n’est jamais gardé ni annulé', () => {
  it('SPEC-045-02-SC06 — gardé : seuls les moyens `matchedByTransferReceipt` ; annulé : jamais les espèces', async () => {
    rememberWalletPayment(
      METHOD_CASH as unknown as PaymentMethodOption,
      {
        id: 'p-cash',
        providerCode: 'cash',
        key: 'pay-o-1-cash',
        request: { orderId: 'o-1', providerCode: 'cash', methodCode: 'cash_on_delivery' },
      },
      1,
    );
    rememberWalletPayment(
      METHOD_AIRTEL as unknown as PaymentMethodOption,
      {
        id: 'p-air',
        providerCode: 'airtel_money',
        key: 'pay-o-1-airtel_money',
        request: { orderId: 'o-1', providerCode: 'airtel_money', methodCode: 'mobile_money' },
      },
      2,
    );
    const known = orderPayments('o-1').payments.map((p) => p.id);
    expect(known).toEqual(['p-air']);

    await changePaymentMethod('o-1', known, key);
    expect(
      (fakeApi.payments.cancel.mock.calls as Array<[string, string]>).map(([, id]) => id),
    ).toEqual(['p-air']);
  });
});
