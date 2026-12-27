/**
 * FEAT-042 (SPEC-042-03), shared since FEAT-046 (SPEC-046-05 R7, FEAT-046-Q16): is the app cut off
 * from DJAFAT? `offline` when the browser says the device lost its network, or when one of the
 * app's requests got no answer at all; `back` for 3 s once an answer arrives again (any answer, or
 * the check `startConnectivity` was given), then `online`. While offline and visible, the check runs
 * every 15 s. Nothing is replayed: the retry queue is the repository owner's part (F-82).
 *
 * Only the SDK's requests count (each app hands its client `watchedFetch`): pictures, map tiles and
 * the live socket do not (a restart of the live server is not the user's network).
 *
 * The site and the courier app use this one module; no React (`sdk-no-presentation`). It works
 * without `window.addEventListener` and without `document` (a phone: React Native has neither), and
 * an app can say itself when it is on screen (`visibility`), the document's visibility otherwise.
 */

export type Connectivity = 'online' | 'offline' | 'back';

/** R4: how often an offline app checks whether DJAFAT answers again. */
export const CONNECTIVITY_CHECK_EVERY_MS = 15_000;
/** R3: how long « De nouveau en ligne » stays. */
export const CONNECTIVITY_BACK_FOR_MS = 3_000;
/** R4: a check with no answer after 10 s counts as no answer (a connection that hangs). */
export const CONNECTIVITY_CHECK_TIMEOUT_MS = 10_000;

/** Whether the app is on screen: no check runs while it is hidden. */
export interface ConnectivityVisibility {
  isVisible(): boolean;
  /** Calls `onChange` when the app is shown or hidden; returns how to stop listening. */
  subscribe(onChange: () => void): () => void;
}

/** The default: the page's visibility, always visible where there is no `document`. */
function documentVisibility(): ConnectivityVisibility {
  return {
    isVisible: () => typeof document === 'undefined' || document.visibilityState !== 'hidden',
    subscribe: (onChange) => {
      if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
        return () => {};
      }
      document.addEventListener('visibilitychange', onChange);
      return () => document.removeEventListener('visibilitychange', onChange);
    },
  };
}

let state: Connectivity = 'online';
const listeners = new Set<() => void>();
let check: (() => Promise<unknown>) | null = null;
let visibility: ConnectivityVisibility = documentVisibility();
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

function scheduleCheck(): void {
  checkTimer = clearTimer(checkTimer);
  if (state !== 'offline' || !check || !visibility.isVisible()) return;
  checkTimer = setTimeout(() => void runCheck(), CONNECTIVITY_CHECK_EVERY_MS);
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
        timeout = setTimeout(
          () => reject(new Error('check timed out')),
          CONNECTIVITY_CHECK_TIMEOUT_MS,
        );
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
  }, CONNECTIVITY_BACK_FOR_MS);
}

export function connectivityState(): Connectivity {
  return state;
}

/** For `useSyncExternalStore`. */
export function subscribeConnectivity(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The browser's network events, where there are any (a phone has none: SPEC-046-05-SC06). */
function browserEvents(): Pick<Window, 'addEventListener' | 'removeEventListener'> | null {
  return typeof window !== 'undefined' && typeof window.addEventListener === 'function'
    ? window
    : null;
}

/**
 * Starts listening (once for the app). `check` is the light request that tells DJAFAT answers
 * again (`api.health()`); passed in so this module does not import the client that imports it.
 * `visibility`: the app's own « on screen » (the courier app's `AppState`), the page's otherwise.
 */
export function startConnectivity(options: {
  readonly check: () => Promise<unknown>;
  readonly visibility?: ConnectivityVisibility;
}): () => void {
  check = options.check;
  if (stopListening) return () => {};
  visibility = options.visibility ?? documentVisibility();
  const events = browserEvents();
  const onOffline = (): void => reportNoResponse();
  const onOnline = (): void => void runCheck();
  const onVisibility = (): void => {
    if (visibility.isVisible()) void runCheck();
    else checkTimer = clearTimer(checkTimer);
  };
  events?.addEventListener('offline', onOffline);
  events?.addEventListener('online', onOnline);
  const stopVisibility = visibility.subscribe(onVisibility);
  stopListening = () => {
    events?.removeEventListener('offline', onOffline);
    events?.removeEventListener('online', onOnline);
    stopVisibility();
    stopListening = null;
  };
  if (events && typeof navigator !== 'undefined' && navigator.onLine === false) reportNoResponse();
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

/** Tests only: back to a fresh app. */
export function resetConnectivity(): void {
  stopListening?.();
  checkTimer = clearTimer(checkTimer);
  backTimer = clearTimer(backTimer);
  check = null;
  visibility = documentVisibility();
  checking = false;
  state = 'online';
  listeners.clear();
}
