import type { ScreenLock } from './screen-keeper';

/**
 * The few browser members used here: the courier app is typed for React Native, without the
 * browser's own types (the same way `offer-alert.web.ts` reaches Web Audio).
 */
interface WakeLockSentinelLike {
  readonly released: boolean;
  release(): Promise<void>;
}
interface WakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}
interface DocumentLike {
  readonly visibilityState?: string;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
  removeEventListener(type: 'visibilitychange', listener: () => void): void;
}

/**
 * FEAT-046 (SPEC-046-04 R4, FEAT-046-Q25): in the browser version, the screen Wake Lock asked of
 * the browser directly — `expo-keep-awake`'s web module asks without checking that the browser
 * has it, and never asks again when the tab comes back. The browser releases the lock when the
 * tab is hidden: the keeper asks again when it is visible, if the courier still works. A browser
 * without Wake Lock, or one that refuses: the take rejects and the keeper ignores it — nothing
 * shows, nothing is written in the console.
 */
export function screenLock(): ScreenLock {
  let sentinel: WakeLockSentinelLike | null = null;
  const scope = globalThis as { navigator?: { wakeLock?: WakeLockLike }; document?: DocumentLike };
  return {
    async take() {
      if (sentinel && !sentinel.released) return;
      sentinel = null;
      const wakeLock = scope.navigator?.wakeLock;
      if (!wakeLock || typeof wakeLock.request !== 'function') {
        throw new Error('No screen Wake Lock in this browser.');
      }
      sentinel = await wakeLock.request('screen');
    },
    async release() {
      const current = sentinel;
      sentinel = null;
      // A lock the browser already released is simply forgotten.
      if (current && !current.released) await current.release();
    },
    onReturn(callback) {
      const doc = scope.document;
      if (!doc || typeof doc.addEventListener !== 'function') return () => {};
      const onChange = (): void => {
        if (doc.visibilityState === 'visible') callback();
      };
      doc.addEventListener('visibilitychange', onChange);
      return () => doc.removeEventListener('visibilitychange', onChange);
    },
  };
}
