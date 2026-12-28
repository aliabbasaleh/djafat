import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONNECTIVITY_BACK_FOR_MS,
  CONNECTIVITY_CHECK_EVERY_MS,
  CONNECTIVITY_CHECK_TIMEOUT_MS,
  connectivityState,
  resetConnectivity,
  startConnectivity,
  watchedFetch,
  type ConnectivityVisibility,
} from './connectivity.js';

/**
 * FEAT-042 (SPEC-042-03): is the app cut off? The browser's own events, and the app's requests to
 * DJAFAT (a request without any answer, or an answer), drive it; a check every 15 s brings it back.
 * FEAT-046 (SPEC-046-05-SC05): these tests came from the site with the module (no jsdom here: a
 * fake `window`, `document` and `navigator`), and the phone's cases follow (SC06).
 */

class FakeDocument extends EventTarget {
  visibilityState: DocumentVisibilityState = 'visible';
}

let fakeWindow: EventTarget;
let fakeDocument: FakeDocument;
let fakeNavigator: { onLine: boolean };

beforeEach(() => {
  vi.useFakeTimers();
  fakeWindow = new EventTarget();
  fakeDocument = new FakeDocument();
  fakeNavigator = { onLine: true };
  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', fakeDocument);
  vi.stubGlobal('navigator', fakeNavigator);
  resetConnectivity();
});

afterEach(() => {
  resetConnectivity();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function goOffline(): void {
  fakeNavigator.onLine = false;
  fakeWindow.dispatchEvent(new Event('offline'));
}

describe('connectivity — l’application sait quand elle est coupée (FEAT-042, SPEC-046-05-SC05)', () => {
  it('SPEC-042-03-SC01 — le navigateur annonce « offline » : hors connexion', () => {
    startConnectivity({ check: vi.fn() });
    expect(connectivityState()).toBe('online');
    goOffline();
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC01 — le site s’ouvre sans réseau : hors connexion dès le départ', () => {
    fakeNavigator.onLine = false;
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
    fakeNavigator.onLine = true;
    fakeWindow.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(check).toHaveBeenCalledTimes(1);
    expect(connectivityState()).toBe('back');
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_BACK_FOR_MS - 1);
    expect(connectivityState()).toBe('back');
    await vi.advanceTimersByTimeAsync(1);
    expect(connectivityState()).toBe('online');
  });

  it('SPEC-042-03-SC04 — « online » sans réponse de la vérification : toujours hors connexion', async () => {
    const check = vi.fn().mockRejectedValue(new Error('no network'));
    startConnectivity({ check });
    goOffline();
    fakeWindow.dispatchEvent(new Event('online'));
    await vi.advanceTimersByTimeAsync(0);
    expect(connectivityState()).toBe('offline');
  });

  it('SPEC-042-03-SC05 — sans signe du navigateur, la vérification de 15 s ramène le site', async () => {
    const check = vi.fn().mockRejectedValueOnce(new Error('still cut')).mockResolvedValue({});
    startConnectivity({ check });
    await watchedFetch(() => Promise.reject(new TypeError('Failed to fetch')))('x').catch(() => {});
    expect(CONNECTIVITY_CHECK_EVERY_MS).toBe(15_000);
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_EVERY_MS - 1);
    expect(check).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(check).toHaveBeenCalledTimes(1);
    expect(connectivityState()).toBe('offline');
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_EVERY_MS);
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
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_EVERY_MS);
    expect(check).toHaveBeenCalledTimes(1);
    expect(CONNECTIVITY_CHECK_TIMEOUT_MS).toBe(10_000);
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_TIMEOUT_MS + CONNECTIVITY_CHECK_EVERY_MS);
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
    fakeDocument.visibilityState = 'hidden';
    goOffline();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(check).not.toHaveBeenCalled();
    fakeDocument.visibilityState = 'visible';
    fakeDocument.dispatchEvent(new Event('visibilitychange'));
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
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_BACK_FOR_MS);
    expect(connectivityState()).toBe('offline');
  });
});

describe('connectivity — sur un téléphone (FEAT-046, SPEC-046-05-SC06)', () => {
  it('SPEC-046-05-SC06 — sans window.addEventListener ni document : le départ ne casse rien, la demande sans réponse coupe', async () => {
    // React Native: `window` is the global object, without the DOM's events; no `document`.
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', undefined);
    vi.stubGlobal('navigator', { product: 'ReactNative' });
    const check = vi.fn().mockResolvedValue({});

    expect(() => startConnectivity({ check })).not.toThrow();
    expect(connectivityState()).toBe('online');

    await watchedFetch(() => Promise.reject(new TypeError('Network request failed')))('x').catch(
      () => {},
    );
    expect(connectivityState()).toBe('offline');
    // Always « visible » without a document: the 15 s check runs and brings it back.
    await vi.advanceTimersByTimeAsync(CONNECTIVITY_CHECK_EVERY_MS);
    expect(check).toHaveBeenCalledTimes(1);
    expect(connectivityState()).toBe('back');
  });

  it('SPEC-046-05-SC06 — l’application dit elle-même si elle est à l’écran : pas de vérification en arrière-plan', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', undefined);
    let active = false;
    // Cast, not annotated: TypeScript would narrow it to `null` and miss the callback's assignment.
    let onChange = null as (() => void) | null;
    const visibility: ConnectivityVisibility = {
      isVisible: () => active,
      subscribe: (listener) => {
        onChange = listener;
        return () => {
          onChange = null;
        };
      },
    };
    const check = vi.fn().mockResolvedValue({});
    const stop = startConnectivity({ check, visibility });

    await watchedFetch(() => Promise.reject(new TypeError('Network request failed')))('x').catch(
      () => {},
    );
    await vi.advanceTimersByTimeAsync(60_000);
    expect(check).not.toHaveBeenCalled();

    active = true;
    onChange?.();
    await vi.advanceTimersByTimeAsync(0);
    expect(check).toHaveBeenCalledTimes(1);
    expect(connectivityState()).toBe('back');

    stop();
    expect(onChange).toBeNull();
  });
});
