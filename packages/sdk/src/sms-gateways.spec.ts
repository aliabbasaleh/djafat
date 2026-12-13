import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

// FEAT-036 — docs/features/FEAT-036-telephones-sms (SPEC-036-01, SPEC-036-02): the routes.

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
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as unknown as typeof fetch,
  });
  return { api, calls };
}

describe('SPEC-036 — les téléphones SMS', () => {
  it('SPEC-036-01-SC01 — `smsGateways.list` lit les téléphones', async () => {
    const { api, calls } = client();
    await api.admin.smsGateways.list();
    expect(calls).toEqual([
      { url: 'http://api.test/v1/admin/sms-gateways', method: 'GET', body: null },
    ]);
  });

  it('SPEC-036-01-SC03 — `smsGateways.register` envoie l’opérateur et le nom', async () => {
    const { api, calls } = client();
    await api.admin.smsGateways.register({
      providerCode: 'airtel_money',
      label: 'Téléphone Airtel 1',
    });
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.url).toBe('http://api.test/v1/admin/sms-gateways');
    expect(JSON.parse(calls[0]?.body ?? 'null')).toEqual({
      providerCode: 'airtel_money',
      label: 'Téléphone Airtel 1',
    });
  });

  it('SPEC-036-02-SC01 — `smsGateways.review` lit les SMS mis de côté', async () => {
    const { api, calls } = client();
    await api.admin.smsGateways.review();
    expect(calls[0]?.url).toBe('http://api.test/v1/admin/sms-gateways/review');
  });
});
