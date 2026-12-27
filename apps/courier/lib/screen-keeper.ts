import { useEffect, useRef } from 'react';

/**
 * FEAT-046 (SPEC-046-04, R-20): the screen kept on while the courier works — online, and busy
 * with an offer or a delivery (`reportsPosition`). The decision is the courier's live status;
 * how the screen is kept on is the platform's (`keep-awake.ts` on a phone, `keep-awake.web.ts`
 * in a browser). This keeper takes one lock at a time, releases only what it took, ignores a
 * refusal and takes again when the app (or the tab) comes back in front while still working.
 */

/** One platform's way of keeping the screen on. */
export interface ScreenLock {
  /** Takes the lock (doing nothing when it is still held); rejects when it cannot be had. */
  take(): Promise<void>;
  /** Releases the lock. */
  release(): Promise<void>;
  /** Calls `callback` each time the app or the tab is in front again; returns how to stop. */
  onReturn(callback: () => void): () => void;
}

export interface ScreenKeeper {
  /** The courier works (`true`) or not: the lock is taken or released on a change only. */
  want(working: boolean): void;
  /** The screen leaves (sign-out): released, and no more listening. */
  stop(): void;
}

export function screenKeeper(lock: ScreenLock): ScreenKeeper {
  let wanted = false;
  let held = false;
  let taking = false;
  let stopped = false;

  async function release(): Promise<void> {
    if (!held) return;
    held = false;
    try {
      await lock.release();
    } catch {
      // Already released by the platform: nothing left to give back.
    }
  }

  async function take(): Promise<void> {
    if (!wanted || taking || stopped) return;
    taking = true;
    try {
      await lock.take();
      held = true;
    } catch {
      // « Erreurs »: refused (no Wake Lock, the app not in front) — ignored, taken again on return.
    } finally {
      taking = false;
    }
    // Stopped working while it was being taken: give it back at once.
    if (!wanted) await release();
  }

  const stopReturn = lock.onReturn(() => {
    if (wanted) void take();
  });

  return {
    want(working) {
      if (stopped || working === wanted) return;
      wanted = working;
      if (working) void take();
      else void release();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      wanted = false;
      stopReturn();
      void release();
    },
  };
}

/**
 * R1–R3: keeps the screen on while `working`, through the platform's `makeLock`; released when
 * `working` turns false and when the component leaves (the sign-out unmounts the app's screens).
 */
export function useScreenKeptOn(working: boolean, makeLock: () => ScreenLock): void {
  const keeper = useRef<ScreenKeeper | null>(null);
  useEffect(() => {
    const current = screenKeeper(makeLock());
    keeper.current = current;
    return () => {
      current.stop();
      keeper.current = null;
    };
  }, [makeLock]);
  useEffect(() => {
    keeper.current?.want(working);
  }, [working]);
}
