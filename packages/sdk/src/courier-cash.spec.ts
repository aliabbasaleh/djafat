import { describe, expect, it, vi } from 'vitest';
import { cashFillPercent, courierCashLevel, type CourierCashStatus } from './courier-cash.js';
import { createApiClient } from './index.js';

// FEAT-035 — docs/features/FEAT-035-argent-du-pilote (SPEC-035-03 R2, SPEC-035-04 R1/R4).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });
const status = (held: string, ceiling: string, blocked = false): CourierCashStatus => ({
  held: xaf(held),
  ceiling: xaf(ceiling),
  blocked,
});

describe('SPEC-035-03 — le niveau des espèces d’un livreur', () => {
  it('SPEC-035-03-SC02 — les seuils : ok sous 80 %, proche dès 80 %, bloqué seulement par le serveur', () => {
    expect(courierCashLevel(status('0', '8000'))).toBe('ok');
    expect(courierCashLevel(status('6399', '8000'))).toBe('ok');
    expect(courierCashLevel(status('6400', '8000'))).toBe('near');
    expect(courierCashLevel(status('7999', '8000'))).toBe('near');
    // The server decides the block: 8 000 held, not flagged yet, is still « near ».
    expect(courierCashLevel(status('8000', '8000'))).toBe('near');
    expect(courierCashLevel(status('11000', '8000', true))).toBe('blocked');
    expect(courierCashLevel(status('100', '8000', true))).toBe('blocked');
  });

  it('SPEC-035-03-SC02 — un plafond 0 désactive le blocage : jamais « proche »', () => {
    expect(courierCashLevel(status('999999', '0'))).toBe('ok');
    expect(cashFillPercent(status('999999', '0'))).toBeNull();
  });

  it('SPEC-035-03-SC02 — en entiers exacts, au-delà des nombres à virgule', () => {
    const big = '90071992547409930'; // > Number.MAX_SAFE_INTEGER
    expect(courierCashLevel(status('72057594037927944', big))).toBe('near');
    expect(courierCashLevel(status('72057594037927943', big))).toBe('ok');
  });
});

describe('SPEC-035-04 — la barre des espèces', () => {
  it('SPEC-035-04-SC04 — remplie au pour cent entier, plafonnée à 100', () => {
    expect(cashFillPercent(status('2000', '8000'))).toBe(25);
    expect(cashFillPercent(status('7000', '8000'))).toBe(87);
    expect(cashFillPercent(status('11000', '8000', true))).toBe(100);
    expect(cashFillPercent(status('0', '8000'))).toBe(0);
  });
});

describe('SPEC-035-01 / SPEC-035-02 / SPEC-035-03 / SPEC-035-04 — les routes', () => {
  function client() {
    const calls: Array<{ url: string; method: string; body: string | null }> = [];
    const api = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({
          url: String(input),
          method: init?.method ?? 'GET',
          body: typeof init?.body === 'string' ? init.body : null,
        });
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });
    return { api, calls };
  }

  it('SPEC-035-01-SC02 — `receipts.list` lit les reçus en attente', async () => {
    const { api, calls } = client();
    await api.admin.receipts.list();
    expect(calls).toEqual([
      { url: 'http://api.test/v1/payments/mobile-money/receipts', method: 'GET', body: null },
    ]);
  });

  it('SPEC-035-01-SC05 — `receipts.record` envoie le reçu tel quel', async () => {
    const { api, calls } = client();
    const input = {
      providerCode: 'airtel_money',
      transactionRef: 'MP2412.1102.A1',
      amount: xaf('5000'),
      senderPhone: '+23566123456',
      receivedAt: '2026-12-13T11:02:00+01:00',
    };
    await api.admin.receipts.record(input);
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.url).toBe('http://api.test/v1/payments/mobile-money/receipts');
    expect(JSON.parse(calls[0]?.body ?? 'null')).toEqual(input);
  });

  it('SPEC-035-02-SC01 — `receipts.remit` rattache un reçu à un livreur', async () => {
    const { api, calls } = client();
    await api.admin.receipts.remit('rcpt/1', 'courier-1');
    expect(calls[0]).toEqual({
      url: 'http://api.test/v1/payments/mobile-money/receipts/rcpt%2F1/remit',
      method: 'POST',
      body: JSON.stringify({ courierId: 'courier-1' }),
    });
  });

  it('SPEC-035-03-SC01 — `couriers.cash` et `courier.getCash` lisent les espèces', async () => {
    const { api, calls } = client();
    await api.admin.couriers.cash('u-1');
    await api.courier.getCash();
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      'GET http://api.test/v1/deliveries/couriers/u-1/cash',
      'GET http://api.test/v1/couriers/me/cash',
    ]);
  });
});
