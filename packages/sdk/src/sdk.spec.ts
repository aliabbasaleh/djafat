import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, createApiClient, NETWORK_MESSAGE } from './index.js';

function mockFetch(handler: (url: string, init: RequestInit) => Response): typeof fetch {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    handler(String(input), init ?? {}),
  ) as unknown as typeof fetch;
}

describe('createApiClient', () => {
  it('calls the versioned base URL and returns parsed JSON', async () => {
    let seenUrl = '';
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((url) => {
        seenUrl = url;
        return new Response(JSON.stringify({ status: 'ok', service: 'djafat-api' }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    });
    const res = await client.health();
    expect(seenUrl).toBe('http://api.test/v1/health');
    expect(res.status).toBe('ok');
  });

  it('attaches a bearer token and an idempotency key', async () => {
    let headers = new Headers();
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      getAccessToken: () => 'tok123',
      fetchImpl: mockFetch((_url, init) => {
        headers = new Headers(init.headers);
        return new Response(null, { status: 204 });
      }),
    });
    await client.http.post('/things', { body: { a: 1 }, idempotencyKey: 'idem-1' });
    expect(headers.get('authorization')).toBe('Bearer tok123');
    expect(headers.get('idempotency-key')).toBe('idem-1');
    expect(headers.get('content-type')).toBe('application/json');
  });

  it('maps the error envelope to ApiClientError', async () => {
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch(
        () =>
          new Response(
            JSON.stringify({
              error: { code: 'ORDER_EXPIRED', message: 'gone', traceId: 'trace-9' },
            }),
            { status: 409, headers: { 'content-type': 'application/json' } },
          ),
      ),
    });
    await expect(client.ready()).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 409,
      code: 'ORDER_EXPIRED',
      traceId: 'trace-9',
    });
  });

  it('wraps network failures', async () => {
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch(() => {
        throw new Error('ECONNREFUSED');
      }),
    });
    const err = await client.health().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiClientError);
    expect((err as ApiClientError).code).toBe('NETWORK');
  });

  it('SPEC-034-06-SC01 — une coupure réseau se dit en français ; « Failed to fetch » reste dans `details`', async () => {
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch(() => {
        throw new TypeError('Failed to fetch');
      }),
    });
    const err = (await client.health().catch((e: unknown) => e)) as ApiClientError;
    expect(err).toMatchObject({
      status: 0,
      code: 'NETWORK',
      message: 'Connexion au serveur impossible : vérifiez votre connexion, puis réessayez.',
      details: { cause: 'Failed to fetch' },
    });
    expect(err.message).toBe(NETWORK_MESSAGE);
  });
});

describe('orders.create (Bloc 8, docs/29 §checkout)', () => {
  it('sends an empty body when no addressId is given — the pre-Bloc-8 default-address fallback', async () => {
    let seenBody: unknown;
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((_url, init) => {
        seenBody = init.body ? JSON.parse(String(init.body)) : undefined;
        return new Response(JSON.stringify({ status: 'created', order: {} }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        });
      }),
    });
    await client.orders.create('idem-1');
    expect(seenBody).toEqual({});
  });

  it('sends ONLY addressId in the body — never a price/fee/commission/total field', async () => {
    let seenBody: unknown;
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((_url, init) => {
        seenBody = init.body ? JSON.parse(String(init.body)) : undefined;
        return new Response(JSON.stringify({ status: 'created', order: {} }), {
          status: 201,
          headers: { 'content-type': 'application/json' },
        });
      }),
    });
    await client.orders.create('idem-1', 'addr-1');
    expect(seenBody).toEqual({ addressId: 'addr-1' });
  });
});

// FEAT-045 (SPEC-045-02, F-06): cancelling a payment still waiting, before paying another way.
describe('payments.cancel (SPEC-045-02)', () => {
  it('SPEC-045-02 R5 — POST /payments/:id/cancel, sans corps, avec la clé donnée', async () => {
    const seen: Array<{ url: string; method: string; key: string | null; body: unknown }> = [];
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((url, init) => {
        seen.push({
          url,
          method: String(init.method),
          key: new Headers(init.headers).get('idempotency-key'),
          body: init.body,
        });
        return new Response(
          JSON.stringify({ status: 'created', payment: { id: 'p 1', status: 'cancelled' } }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }),
    });
    const res = await client.payments.cancel('cancel-p 1-a1', 'p 1');
    expect(seen).toEqual([
      {
        url: 'http://api.test/v1/payments/p%201/cancel',
        method: 'POST',
        key: 'cancel-p 1-a1',
        body: undefined,
      },
    ]);
    expect(res.payment.status).toBe('cancelled');
  });
});

describe('addresses client (Bloc 8, docs/29)', () => {
  it('lists, creates, updates, sets default and removes against the expected routes', async () => {
    const calls: Array<{ method: string; url: string; body: unknown }> = [];
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((url, init) => {
        calls.push({
          method: init.method ?? 'GET',
          url,
          body: init.body ? JSON.parse(String(init.body)) : undefined,
        });
        return new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    });

    await client.addresses.list();
    await client.addresses.get('a1');
    await client.addresses.create({ label: 'Maison' });
    await client.addresses.update('a1', { label: 'Bureau' });
    await client.addresses.setDefault('a1');
    await client.addresses.remove('a1');

    expect(calls).toEqual([
      { method: 'GET', url: 'http://api.test/v1/users/me/addresses', body: undefined },
      { method: 'GET', url: 'http://api.test/v1/users/me/addresses/a1', body: undefined },
      {
        method: 'POST',
        url: 'http://api.test/v1/users/me/addresses',
        body: { label: 'Maison' },
      },
      {
        method: 'PATCH',
        url: 'http://api.test/v1/users/me/addresses/a1',
        body: { label: 'Bureau' },
      },
      {
        method: 'POST',
        url: 'http://api.test/v1/users/me/addresses/a1/default',
        body: undefined,
      },
      { method: 'DELETE', url: 'http://api.test/v1/users/me/addresses/a1', body: undefined },
    ]);
  });
});

describe('FEAT-018 — landmarks, voice notes', () => {
  it('SPEC-018-01-SC01 / SPEC-018-03-SC01 — searches landmarks and manages the voice note on the expected routes', async () => {
    const calls: Array<{ method: string; url: string; body: unknown }> = [];
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((url, init) => {
        calls.push({
          method: init.method ?? 'GET',
          url,
          body: init.body ? JSON.parse(String(init.body)) : undefined,
        });
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    });

    await client.landmarks.search('mosquée');
    await client.addresses.setVoiceNote('a1', {
      mime: 'audio/webm',
      dataBase64: 'AAAA',
      durationMs: 4000,
    });
    await client.addresses.getVoiceNote('a1');
    await client.addresses.removeVoiceNote('a1');
    await client.courier.deliveries.getVoiceNote('d1');

    expect(calls).toEqual([
      {
        method: 'GET',
        url: 'http://api.test/v1/landmarks?q=mosqu%C3%A9e',
        body: undefined,
      },
      {
        method: 'PUT',
        url: 'http://api.test/v1/users/me/addresses/a1/voice-note',
        body: { mime: 'audio/webm', dataBase64: 'AAAA', durationMs: 4000 },
      },
      {
        method: 'GET',
        url: 'http://api.test/v1/users/me/addresses/a1/voice-note',
        body: undefined,
      },
      {
        method: 'DELETE',
        url: 'http://api.test/v1/users/me/addresses/a1/voice-note',
        body: undefined,
      },
      {
        method: 'GET',
        url: 'http://api.test/v1/couriers/me/deliveries/d1/voice-note',
        body: undefined,
      },
    ]);
  });

  // FE-03: the customer delivery code, fetched by delivery id.
  it('fetches the customer delivery code from /deliveries/:id/code', async () => {
    let seen = { url: '', method: '' };
    const client = createApiClient({
      baseUrl: 'http://api.test/v1',
      fetchImpl: mockFetch((url, init) => {
        seen = { url, method: init.method ?? 'GET' };
        return new Response(
          JSON.stringify({ code: '4821', expiresAt: '2026-11-14T12:00:00.000Z' }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        );
      }),
    });
    const res = await client.orders.deliveryCode('del 1');
    expect(seen).toEqual({ url: 'http://api.test/v1/deliveries/del%201/code', method: 'GET' });
    expect(res.code).toBe('4821');
  });
});
