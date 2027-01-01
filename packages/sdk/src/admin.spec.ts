import { describe, expect, it, vi } from 'vitest';
import { createApiClient } from './index.js';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-04: the stuck events).

describe('SPEC-034-04 — la liste des événements bloqués', () => {
  it('SPEC-034-04 — `outbox.stuck` lit `GET /admin/outbox/stuck` avec la page et la taille', async () => {
    const urls: string[] = [];
    const api = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return new Response(JSON.stringify({ rows: [], total: 0, page: 2, limit: 20 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });
    await expect(api.admin.outbox.stuck({ page: 2, limit: 20 })).resolves.toEqual({
      rows: [],
      total: 0,
      page: 2,
      limit: 20,
    });
    await api.admin.outbox.stuck();
    expect(urls).toEqual([
      'http://api.test/v1/admin/outbox/stuck?page=2&limit=20',
      'http://api.test/v1/admin/outbox/stuck',
    ]);
  });
});

describe('SPEC-049-02 — la livraison échouée lue par l’équipe', () => {
  it('SPEC-049-02 R3 — `deliveries.get` lit `GET /deliveries/:id`', async () => {
    const urls: string[] = [];
    const delivery = {
      id: 'd1',
      orderId: 'o1',
      status: 'failed',
      failedAt: '2026-12-27T14:05:00.000Z',
      failedReason: 'Client absent',
    };
    const api = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return new Response(JSON.stringify(delivery), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });
    await expect(api.admin.deliveries.get('d1')).resolves.toEqual(delivery);
    expect(urls).toEqual(['http://api.test/v1/deliveries/d1']);
  });
});

describe('SPEC-050-01 — la commande lue par l’équipe (contrat docs/40 §1)', () => {
  it('SPEC-050-01 R1 — `orders.get` et `payments.ofOrder` lisent les routes du contrat', async () => {
    const urls: string[] = [];
    const api = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL) => {
        urls.push(String(input));
        return new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });
    await api.admin.orders.get('o1');
    await api.admin.payments.ofOrder('o1');
    expect(urls).toEqual([
      'http://api.test/v1/admin/orders/o1',
      'http://api.test/v1/admin/payments?orderId=o1',
    ]);
  });
});

describe('SPEC-051-08 — le relevé d’un opérateur', () => {
  it('SPEC-051-08 R1 — `finance.recordSettlement` envoie le relevé une seule fois (clé d’idempotence)', async () => {
    const sent: unknown[] = [];
    const api = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        sent.push([
          init?.method,
          String(input),
          new Headers(init?.headers).get('idempotency-key'),
          JSON.parse(String(init?.body)),
        ]);
        return new Response(JSON.stringify({ status: 'created', settlement: { id: 's1' } }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });
    const input = {
      providerCode: 'airtel_money',
      periodStart: '2026-12-20T23:00:00.000Z',
      periodEnd: '2026-12-27T22:59:59.000Z',
      currency: 'XAF',
      grossMinor: '100000',
      feesMinor: '2000',
      netMinor: '98000',
    };
    await expect(api.admin.finance.recordSettlement('releve-1', input)).resolves.toEqual({
      status: 'created',
      settlement: { id: 's1' },
    });
    expect(sent).toEqual([['POST', 'http://api.test/v1/admin/settlements', 'releve-1', input]]);
  });
});
