import { afterEach, describe, expect, it, vi } from 'vitest';
import type * as SdkModule from '@djafat/sdk';

/**
 * FEAT-048 (SPEC-048-04 R1): the console's own client tells the offline banner
 * whether DJAFAT answers — in the browser only. The console has no DOM test
 * environment: `window` is stubbed, then a fresh copy of the client (and of the
 * SDK it shares its state with) is imported, as the page or the server would.
 * `fetch` must keep the page as its receiver (browsers refuse it otherwise,
 * « Illegal invocation »): the stub refuses it the same way.
 */

let sdk: typeof SdkModule | null = null;

async function freshClient(inBrowser: boolean) {
  vi.resetModules();
  if (inBrowser) {
    vi.stubGlobal('window', {
      localStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
      dispatchEvent: vi.fn(),
    });
  }
  sdk = await import('@djafat/sdk');
  sdk.resetConnectivity();
  const { api } = await import('./api');
  return { api, sdk };
}

function browserFetch(answer: () => Promise<Response>): typeof fetch {
  return function (this: unknown) {
    if (this !== globalThis) return Promise.reject(new TypeError('Illegal invocation'));
    return answer();
  } as typeof fetch;
}

const noAnswer = () => Promise.reject(new TypeError('Failed to fetch'));
const answer = (status: number, body: unknown) => () =>
  Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );

afterEach(() => {
  sdk?.resetConnectivity();
  sdk = null;
  vi.unstubAllGlobals();
});

describe('api — the requests the console’s offline banner watches (SPEC-048-04 R1)', () => {
  it('SPEC-048-04-SC04 — in the browser: no answer is « hors connexion », the next answer « de nouveau en ligne »', async () => {
    const { api, sdk: shared } = await freshClient(true);
    vi.stubGlobal('fetch', browserFetch(noAnswer));
    await expect(api.health()).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
    expect(shared.connectivityState()).toBe('offline');

    vi.stubGlobal('fetch', browserFetch(answer(200, { status: 'ok' })));
    await api.health();
    expect(shared.connectivityState()).toBe('back');
  });

  it('SPEC-048-04-SC04 — a server error is an answer, not a cut', async () => {
    const { api, sdk: shared } = await freshClient(true);
    vi.stubGlobal('fetch', browserFetch(answer(500, { code: 'INTERNAL', message: 'boom' })));
    await expect(api.health()).rejects.toMatchObject({ status: 500 });
    expect(shared.connectivityState()).toBe('online');
  });

  it('SPEC-048-04-SC04 — outside the browser (the server rendering): the plain fetch, nothing watched', async () => {
    // The SDK binds the plain `fetch` when the client is made: it is stubbed before.
    const plain = vi.fn(noAnswer);
    vi.stubGlobal('fetch', plain);
    const { api, sdk: shared } = await freshClient(false);
    await expect(api.health()).rejects.toMatchObject({ status: 0, code: 'NETWORK' });
    expect(plain).toHaveBeenCalledTimes(1);
    expect(shared.connectivityState()).toBe('online');
  });
});
