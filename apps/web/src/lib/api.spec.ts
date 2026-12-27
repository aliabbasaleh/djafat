// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// FEAT-046 (SPEC-046-05-SC05): the module now lives in the SDK, shared with the courier app.
import { connectivityState, resetConnectivity } from '@djafat/sdk';
import { api } from './api';

/**
 * FEAT-042 (SPEC-042-03 R1, R2): the site's own client tells the offline banner whether DJAFAT
 * answers. `fetch` must keep the page as its receiver (browsers refuse it otherwise, « Illegal
 * invocation »): the stub below refuses it the same way.
 */
function browserFetch(answer: () => Promise<Response>): typeof fetch {
  return function (this: unknown) {
    if (this !== globalThis) return Promise.reject(new TypeError('Illegal invocation'));
    return answer();
  } as typeof fetch;
}

beforeEach(() => resetConnectivity());
afterEach(() => {
  vi.unstubAllGlobals();
  resetConnectivity();
});

describe('api — the requests the offline banner watches (FEAT-042)', () => {
  it('SPEC-042-03-SC02 — a request with no answer marks the site offline', async () => {
    vi.stubGlobal(
      'fetch',
      browserFetch(() => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await expect(api.health()).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC03 — a server error is not a cut', async () => {
    vi.stubGlobal(
      'fetch',
      browserFetch(() =>
        Promise.resolve(
          new Response(JSON.stringify({ code: 'INTERNAL', message: 'boom' }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          }),
        ),
      ),
    );
    await expect(api.health()).rejects.toMatchObject({ status: 500 });
    expect(connectivityState()).toBe('online');
  });

  it('SPEC-042-03-SC06 — an answer after a cut: « De nouveau en ligne »', async () => {
    vi.stubGlobal(
      'fetch',
      browserFetch(() => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await api.health().catch(() => undefined);
    expect(connectivityState()).toBe('offline');
    vi.stubGlobal(
      'fetch',
      browserFetch(() =>
        Promise.resolve(
          new Response(JSON.stringify({ status: 'ok' }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        ),
      ),
    );
    await api.health();
    expect(connectivityState()).toBe('back');
  });
});
