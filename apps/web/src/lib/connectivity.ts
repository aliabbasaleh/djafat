/**
 * FEAT-042 (SPEC-042-03): is the site cut off from DJAFAT? `offline` when the browser says the
 * device lost its network, or when one of the site's requests got no answer at all; `back` for 3 s
 * once an answer arrives again (any answer, or the check `startConnectivity` was given), then
 * `online`. While offline and visible, the check runs every 15 s. Nothing is replayed: the retry
 * queue is the repository owner's part (F-82).
 *
 * Only the SDK's requests count (`lib/api.ts` hands it `watchedFetch`): pictures, map tiles and the
 * live socket do not (a restart of the live server is not the customer's network).
 */

export type Connectivity = 'online' | 'offline' | 'back';

/** R4: how often an offline site checks whether DJAFAT answers again. */
export const CHECK_EVERY_MS = 15_000;
/** R3: how long « De nouveau en ligne » stays. */
export const BACK_FOR_MS = 3_000;
/** R4: a check with no answer after 10 s counts as no answer (a connection that hangs). */
export const CHECK_TIMEOUT_MS = 10_000;

let state: Connectivity = 'online';
const listeners = new Set<() => void>();
let check: (() => Promise<unknown>) | null = null;
let checking = false;
let checkTimer: ReturnType<typeof setTimeout> | null = null;
let backTimer: ReturnType<typeof setTimeout> | null = null;
let stopListening: (() => void) | null = null;

function set(next: Connectivity): void {
  if (state === next) return;
  state = next;
  for (const listener of listeners) listener();
}

function clearTimer(timer: ReturnType<typeof setTimeout> | null): null {
  if (timer !== null) clearTimeout(timer);
  return null;
}

function visible(): boolean {
  return typeof document === 'undefined' || document.visibilityState !== 'hidden';
}

function scheduleCheck(): void {
  checkTimer = clearTimer(checkTimer);
  if (state !== 'offline' || !check || !visible()) return;
  checkTimer = setTimeout(() => void runCheck(), CHECK_EVERY_MS);
}

/** R4: at most one check at a time; its answer (through `watchedFetch`, or here) decides. */
async function runCheck(): Promise<void> {
  checkTimer = clearTimer(checkTimer);
  if (state !== 'offline' || !check || checking) return;
  checking = true;
  let timeout: ReturnType<typeof setTimeout> | null = null;
  try {
    await Promise.race([
      check(),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error('check timed out')), CHECK_TIMEOUT_MS);
      }),
    ]);
    reportResponse();
  } catch {
    // Still cut off: the next check comes 15 s later.
  } finally {
    clearTimer(timeout);
    checking = false;
    scheduleCheck();
  }
}

function reportNoResponse(): void {
  backTimer = clearTimer(backTimer);
  if (state === 'offline') return;
  set('offline');
  scheduleCheck();
}

function reportResponse(): void {
  if (state !== 'offline') return;
  checkTimer = clearTimer(checkTimer);
  set('back');
  backTimer = setTimeout(() => {
    backTimer = null;
    set('online');
  }, BACK_FOR_MS);
}

export function connectivityState(): Connectivity {
  return state;
}

/** For `useSyncExternalStore`. */
export function subscribeConnectivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Starts listening to the browser (once for the page). `check` is the light request that tells
 * DJAFAT answers again (`api.health()`); passed in so this module does not import the client that
 * imports it.
 */
export function startConnectivity(options: { readonly check: () => Promise<unknown> }): () => void {
  check = options.check;
  if (stopListening || typeof window === 'undefined') return () => {};
  const onOffline = (): void => reportNoResponse();
  const onOnline = (): void => void runCheck();
  const onVisibility = (): void => {
    if (visible()) void runCheck();
    else checkTimer = clearTimer(checkTimer);
  };
  window.addEventListener('offline', onOffline);
  window.addEventListener('online', onOnline);
  document.addEventListener('visibilitychange', onVisibility);
  stopListening = () => {
    window.removeEventListener('offline', onOffline);
    window.removeEventListener('online', onOnline);
    document.removeEventListener('visibilitychange', onVisibility);
    stopListening = null;
  };
  if (window.navigator.onLine === false) reportNoResponse();
  return stopListening;
}

function isAbort(err: unknown): boolean {
  return (
    typeof err === 'object' && err !== null && (err as { name?: unknown }).name === 'AbortError'
  );
}

/** R1, R2: the SDK's `fetch`, watched — no answer at all is a cut; any answer is the network. */
export function watchedFetch(inner: typeof fetch): typeof fetch {
  return async (input, init) => {
    let res: Response;
    try {
      res = await inner(input, init);
    } catch (err) {
      if (!isAbort(err)) reportNoResponse();
      throw err;
    }
    reportResponse();
    return res;
  };
}

/** Tests only: back to a fresh page. */
export function resetConnectivity(): void {
  stopListening?.();
  checkTimer = clearTimer(checkTimer);
  backTimer = clearTimer(backTimer);
  check = null;
  checking = false;
  state = 'online';
  listeners.clear();
}
