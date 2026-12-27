import { describe, expect, it, vi } from 'vitest';
import type { SignedIn } from './auth.js';
import { holdSession, type HeldClientFactory } from './held-session.js';
import { createApiClient } from './index.js';

// FEAT-046 — docs/features/FEAT-046-livreur-fin-du-plan (SPEC-046-02: the session of an account
// that is not a courier yet, held in memory while it becomes one). FEAT-048 (SPEC-048-02 R8): in
// the SDK, shared with the restaurant console; the cases are those of the courier app, unchanged.

const SIGNED_IN: SignedIn = {
  access: 'acc-1',
  accessExpiresAt: '2026-12-26T10:15:00.000Z',
  refresh: 'ref-1',
  refreshExpiresAt: '2027-01-25T10:00:00.000Z',
  user: {
    id: 'u-halime',
    phone: '+23566112233',
    email: 'halime@gmail.com',
    emailVerified: true,
    phoneVerified: false,
    hasPassword: true,
    fullName: 'Halimé Abakar',
    roles: ['customer'],
  },
  deviceToken: 'device-1',
};

interface Seen {
  readonly method: string;
  readonly path: string;
  readonly token: string | null;
  readonly body: unknown;
}

/** A fake API: `/auth/refresh` rotates `ref-N` into `ref-N+1` unless told to refuse. */
function fakeApi(options: { refuseRefresh?: boolean; expiredAccess?: Set<string> } = {}) {
  const seen: Seen[] = [];
  const expired = options.expiredAccess ?? new Set<string>();
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const path = url.pathname.replace(/^\/v1/, '');
    const auth = new Headers(init?.headers).get('authorization');
    const token = auth ? auth.replace(/^Bearer /, '') : null;
    const body = init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined;
    seen.push({ method: init?.method ?? 'GET', path, token, body });
    if (path === '/auth/refresh') {
      if (options.refuseRefresh) {
        return json(401, { code: 'UNAUTHENTICATED', message: 'Session expired' });
      }
      const n = Number(String((body as { refresh: string }).refresh).replace('ref-', ''));
      return json(200, {
        access: `acc-${n + 1}`,
        accessExpiresAt: '2026-12-26T10:30:00.000Z',
        refresh: `ref-${n + 1}`,
        refreshExpiresAt: '2027-01-25T10:00:00.000Z',
      });
    }
    if (!token || expired.has(token)) {
      return json(401, { code: 'UNAUTHENTICATED', message: 'Unauthenticated' });
    }
    if (path === '/auth/logout') return new Response(null, { status: 204 });
    if (path === '/me') return json(200, SIGNED_IN.user);
    return json(404, { code: 'NOT_FOUND', message: 'Not found' });
  }) as typeof fetch;
  const makeClient: HeldClientFactory = (wiring) =>
    createApiClient({ baseUrl: 'https://api.test/v1', fetchImpl, ...wiring });
  return { seen, makeClient };
}

describe('SPEC-046-02 — the held session', () => {
  it('SPEC-046-02 R1 — calls carry the held token; the app’s own client is not involved', async () => {
    const server = fakeApi();
    const held = holdSession(SIGNED_IN, server.makeClient, vi.fn());

    await held.api.auth.me();

    expect(server.seen).toEqual([{ method: 'GET', path: '/me', token: 'acc-1', body: undefined }]);
    expect(held.signedIn.deviceToken).toBe('device-1');
  });

  it('SPEC-046-02 R4, FEAT-046-Q08 — renewed once for the role, then forgotten: it never renews again', async () => {
    const server = fakeApi({ expiredAccess: new Set(['acc-2']) });
    const held = holdSession(SIGNED_IN, server.makeClient, vi.fn());

    const tokens = await held.renew();
    expect(tokens).toEqual({ access: 'acc-2', refresh: 'ref-2' });
    held.forget();

    // A later call goes without a token, and nothing tries the refresh token the app now owns.
    await expect(held.api.auth.me()).rejects.toMatchObject({ status: 401 });
    expect(server.seen.map((s) => [s.path, s.token, s.body])).toEqual([
      // The SDK sends the stale access token along; the refresh token is what renews.
      ['/auth/refresh', 'acc-1', { refresh: 'ref-1' }],
      ['/me', null, undefined],
    ]);
    expect(await held.renew()).toBeNull();
  });

  it('SPEC-046-02 « Erreurs » — an expired access token is renewed on the way, without a word', async () => {
    const server = fakeApi({ expiredAccess: new Set(['acc-1']) });
    const onExpired = vi.fn();
    const held = holdSession(SIGNED_IN, server.makeClient, onExpired);

    await held.api.auth.me();

    expect(server.seen.map((s) => [s.path, s.token])).toEqual([
      ['/me', 'acc-1'],
      ['/auth/refresh', 'acc-1'],
      ['/me', 'acc-2'],
    ]);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('SPEC-046-02 « Erreurs » — the session refused by the server: `onExpired` once, the tokens gone', async () => {
    const server = fakeApi({ refuseRefresh: true, expiredAccess: new Set(['acc-1']) });
    const onExpired = vi.fn();
    const held = holdSession(SIGNED_IN, server.makeClient, onExpired);

    await expect(held.api.auth.me()).rejects.toMatchObject({ status: 401 });
    await expect(held.api.auth.me()).rejects.toMatchObject({ status: 401 });

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(server.seen.at(-1)).toMatchObject({ path: '/me', token: null });
  });

  it('SPEC-046-02 « Erreurs » — the last renewal refused: null, and `onExpired` is not called (the caller says it)', async () => {
    const server = fakeApi({ refuseRefresh: true });
    const onExpired = vi.fn();
    const held = holdSession(SIGNED_IN, server.makeClient, onExpired);

    expect(await held.renew()).toBeNull();
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('SPEC-046-02-SC04 — « Annuler » closes the session on the server, then nothing is held', async () => {
    const server = fakeApi();
    const onExpired = vi.fn();
    const held = holdSession(SIGNED_IN, server.makeClient, onExpired);

    await held.close();

    expect(server.seen).toEqual([
      { method: 'POST', path: '/auth/logout', token: 'acc-1', body: undefined },
    ]);
    expect(await held.renew()).toBeNull();
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('SPEC-046-02 R5 — « Annuler » after the access token expired: renewed once, then closed', async () => {
    const server = fakeApi({ expiredAccess: new Set(['acc-1']) });
    const held = holdSession(SIGNED_IN, server.makeClient, vi.fn());

    await held.close();

    expect(server.seen.map((s) => [s.path, s.token])).toEqual([
      ['/auth/logout', 'acc-1'],
      ['/auth/refresh', 'acc-1'],
      ['/auth/logout', 'acc-2'],
    ]);
  });
});
