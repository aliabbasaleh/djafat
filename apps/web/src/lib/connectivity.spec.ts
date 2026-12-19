// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BACK_FOR_MS,
  CHECK_EVERY_MS,
  CHECK_TIMEOUT_MS,
  connectivityState,
  resetConnectivity,
  startConnectivity,
  watchedFetch,
} from './connectivity';

/**
 * FEAT-042 (SPEC-042-03): is the site cut off? The browser's own events, and the site's requests to
 * DJAFAT (a request without any answer, or an answer), drive it; a check every 15 s brings it back.
 */

let online = true;
let visibility: DocumentVisibilityState = 'visible';

beforeEach(() => {
  vi.useFakeTimers();
  online = true;
  visibility = 'visible';
  vi.spyOn(window.navigator, 'onLine', 'get').mockImplementation(() => online);
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
  resetConnectivity();
});

afterEach(() => {
  resetConnectivity();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function goOffline(): void {
  online = false;
  window.dispatchEvent(new Event('offline'));
}

describe('connectivity — le site sait quand il est coupé (FEAT-042)', () => {
  it('SPEC-042-03-SC01 — le navigateur annonce « offline » : hors connexion', () => {
    startConnectivity({ check: vi.fn() });
    expect(connectivityState()).toBe('online');
    goOffline();
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC01 — le site s’ouvre sans réseau : hors connexion dès le départ', () => {
    online = false;
    startConnectivity({ check: vi.fn() });
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC02 — une demande sans réponse : hors connexion, et l’erreur passe', async () => {
    startConnectivity({ check: vi.fn() });
    const failing = watchedFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(failing('https://api.example/v1/orders/mine')).rejects.toThrow('Failed to fetch');
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC03 — une erreur du serveur ou un abandon voulu n’est pas une coupure', async () => {
    startConnectivity({ check: vi.fn() });
    const serverError = watchedFetch(() => Promise.resolve(new Response('{}', { status: 500 })));
    expect((await serverError('https://api.example/v1/x')).status).toBe(500);
    const aborted = watchedFetch(() =>
      Promise.reject(new DOMException('The operation was aborted.', 'AbortError')),
    );
    await expect(aborted('https://api.example/v1/x')).rejects.toThrow('aborted');
    expect(connectivityState()).toBe('online');
  });

  it('SPEC-042-03-SC04 — le réseau revient et la vérification répond : « de retour » 3 s, puis en ligne', async () => {
    const check = vi.fn().mockResolvedValue({ status: 'ok' });
    startConnectivity({ check });
    goOffline();
    online = true;
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(check).toHaveBeenCalledTimes(1);
    expect(connectivityState()).toBe('back');
    await vi.advanceTimersByTimeAsync(BACK_FOR_MS - 1);
    expect(connectivityState()).toBe('back');
    await vi.advanceTimersByTimeAsync(1);
    expect(connectivityState()).toBe('online');
  });

  it('SPEC-042-03-SC04 — « online » sans réponse de la vérification : toujours hors connexion', async () => {
    const check = vi.fn().mockRejectedValue(new Error('no network'));
    startConnectivity({ check });
    goOffline();
    window.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC05 — sans signe du navigateur, la vérification de 15 s ramène le site', async () => {
    const check = vi.fn().mockRejectedValueOnce(new Error('still cut')).mockResolvedValue({});
    startConnectivity({ check });
    await watchedFetch(() => Promise.reject(new TypeError('Failed to fetch')))('x').catch(() => {});
    expect(CHECK_EVERY_MS).toBe(15_000);
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS - 1);
    expect(check).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(check).toHaveBeenCalledTimes(1);
    expect(connectivityState()).toBe('offline');
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS);
    expect(check).toHaveBeenCalledTimes(2);
    expect(connectivityState()).toBe('back');
  });

  it('SPEC-042-03-SC05 — une vérification qui ne répond jamais compte comme une coupure : la suivante part 15 s plus tard', async () => {
    const check = vi
      .fn()
      .mockImplementationOnce(() => new Promise(() => {}))
      .mockResolvedValue({});
    startConnectivity({ check });
    await watchedFetch(() => Promise.reject(new TypeError('Failed to fetch')))('x').catch(() => {});
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS);
    expect(check).toHaveBeenCalledTimes(1);
    expect(CHECK_TIMEOUT_MS).toBe(10_000);
    await vi.advanceTimersByTimeAsync(CHECK_TIMEOUT_MS + CHECK_EVERY_MS);
    expect(check).toHaveBeenCalledTimes(2);
    expect(connectivityState()).toBe('back');
  });

  it('SPEC-042-03-SC06 — une réponse à une demande du site suffit à revenir', async () => {
    startConnectivity({ check: vi.fn() });
    goOffline();
    await watchedFetch(() => Promise.resolve(new Response('{}', { status: 200 })))('x');
    expect(connectivityState()).toBe('back');
  });

  it('SPEC-042-03-SC07 — pas de vérification en ligne, ni onglet caché', async () => {
    const check = vi.fn().mockResolvedValue({});
    startConnectivity({ check });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(check).not.toHaveBeenCalled();
    visibility = 'hidden';
    goOffline();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(check).not.toHaveBeenCalled();
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(check).toHaveBeenCalledTimes(1);
  });

  it('SPEC-042-03-SC04 — une nouvelle coupure pendant « de retour » remet la coupure', async () => {
    startConnectivity({ check: vi.fn() });
    goOffline();
    await watchedFetch(() => Promise.resolve(new Response('{}')))('x');
    expect(connectivityState()).toBe('back');
    goOffline();
    expect(connectivityState()).toBe('offline');
    await vi.advanceTimersByTimeAsync(BACK_FOR_MS);
    expect(connectivityState()).toBe('offline');
  });
});
