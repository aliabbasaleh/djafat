import { afterEach, describe, expect, it, vi } from 'vitest';
import { screenKeeper, type ScreenLock } from './screen-keeper';
import { screenLock as webScreenLock } from './keep-awake.web';

// FEAT-046 — docs/features/FEAT-046-livreur-fin-du-plan (SPEC-046-04, the screen kept on while
// the courier works).

/** Lets every pending promise settle. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** A fake platform lock: it counts what is taken and released, and may refuse. */
function fakeLock(options: { refuse?: () => boolean } = {}) {
  const calls: string[] = [];
  let returnCallback: (() => void) | null = null;
  const lock: ScreenLock = {
    take: vi.fn(async () => {
      calls.push('take');
      if (options.refuse?.()) throw new Error('refused');
    }),
    release: vi.fn(async () => {
      calls.push('release');
    }),
    onReturn: (callback) => {
      returnCallback = callback;
      return () => {
        returnCallback = null;
      };
    },
  };
  return { lock, calls, comeBack: () => returnCallback?.() };
}

describe('SPEC-046-04 — the screen kept on while the courier works', () => {
  it('SPEC-046-04-SC01 — online: taken; offline: released', async () => {
    const { lock, calls } = fakeLock();
    const keeper = screenKeeper(lock);

    keeper.want(true);
    await settle();
    keeper.want(false);
    await settle();

    expect(calls).toEqual(['take', 'release']);
  });

  it('SPEC-046-04-SC02 — online, then busy with an offer and a delivery: no new take, no release', async () => {
    const { lock, calls } = fakeLock();
    const keeper = screenKeeper(lock);

    keeper.want(true); // online
    await settle();
    keeper.want(true); // busy: an offer
    keeper.want(true); // busy: the delivery accepted
    await settle();

    expect(calls).toEqual(['take']);
  });

  it('SPEC-046-04-SC03 — the sign-out (the screens leave): released, and nothing listens any more', async () => {
    const { lock, calls, comeBack } = fakeLock();
    const keeper = screenKeeper(lock);

    keeper.want(true);
    await settle();
    keeper.stop();
    await settle();
    comeBack();
    keeper.want(true);
    await settle();

    expect(calls).toEqual(['take', 'release']);
  });

  it('SPEC-046-04 « Erreurs » — a refused take is ignored, nothing is released, and it is taken again on return', async () => {
    let refuse = true;
    const { lock, calls, comeBack } = fakeLock({ refuse: () => refuse });
    const keeper = screenKeeper(lock);

    keeper.want(true);
    await settle();
    refuse = false;
    comeBack();
    await settle();

    expect(calls).toEqual(['take', 'take']);
    keeper.want(false);
    await settle();
    expect(calls).toEqual(['take', 'take', 'release']);
  });

  it('SPEC-046-04 « Erreurs » — a refused take, then offline: nothing to release', async () => {
    const { lock, calls } = fakeLock({ refuse: () => true });
    const keeper = screenKeeper(lock);

    keeper.want(true);
    await settle();
    keeper.want(false);
    await settle();

    expect(calls).toEqual(['take']);
  });

  it('SPEC-046-04 « Erreurs » — one take at a time; offline while taking: given back at once', async () => {
    let finish: (() => void) | null = null;
    const calls: string[] = [];
    const lock: ScreenLock = {
      take: () => {
        calls.push('take');
        return new Promise<void>((resolve) => {
          finish = resolve;
        });
      },
      release: async () => {
        calls.push('release');
      },
      onReturn: () => () => {},
    };
    const keeper = screenKeeper(lock);

    keeper.want(true);
    keeper.want(false);
    keeper.want(true);
    expect(calls).toEqual(['take']);
    keeper.want(false);
    finish!();
    await settle();

    expect(calls).toEqual(['take', 'release']);
  });
});

/** A fake browser: `navigator.wakeLock` that counts its requests, and a document that can hide. */
function fakeBrowser(options: { wakeLock?: boolean; refuse?: boolean } = {}) {
  const requests: Array<{ released: boolean; release: () => Promise<void> }> = [];
  const listeners = new Set<() => void>();
  const doc = {
    visibilityState: 'visible',
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  };
  const wakeLock = {
    request: vi.fn(async () => {
      if (options.refuse) throw new DOMException('Wake Lock refused', 'NotAllowedError');
      const sentinel = {
        released: false,
        release: vi.fn(async () => {
          sentinel.released = true;
        }),
      };
      requests.push(sentinel);
      return sentinel;
    }),
  };
  vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', options.wakeLock === false ? {} : { wakeLock });
  const setVisibility = (state: 'visible' | 'hidden') => {
    doc.visibilityState = state;
    // The browser releases the screen lock of a hidden tab by itself.
    if (state === 'hidden') for (const sentinel of requests) sentinel.released = true;
    for (const listener of listeners) listener();
  };
  return { wakeLock, requests, setVisibility };
}

describe('SPEC-046-04 — the browser version (Wake Lock)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('SPEC-046-04-SC04 — the tab hidden then shown again: the Wake Lock is asked again', async () => {
    const browser = fakeBrowser();
    const keeper = screenKeeper(webScreenLock());

    keeper.want(true);
    await settle();
    browser.setVisibility('hidden');
    browser.setVisibility('visible');
    await settle();

    expect(browser.wakeLock.request).toHaveBeenCalledTimes(2);
    expect(browser.wakeLock.request).toHaveBeenCalledWith('screen');
    keeper.want(false);
    await settle();
    expect(browser.requests.at(-1)?.released).toBe(true);
  });

  it('SPEC-046-04-SC04 — gone offline while the tab was hidden: not asked again', async () => {
    const browser = fakeBrowser();
    const keeper = screenKeeper(webScreenLock());

    keeper.want(true);
    await settle();
    browser.setVisibility('hidden');
    keeper.want(false);
    browser.setVisibility('visible');
    await settle();

    expect(browser.wakeLock.request).toHaveBeenCalledTimes(1);
  });

  it('SPEC-046-04-SC04 — a visible tab still holding its lock: not asked twice', async () => {
    const browser = fakeBrowser();
    const keeper = screenKeeper(webScreenLock());

    keeper.want(true);
    await settle();
    browser.setVisibility('visible');
    await settle();

    expect(browser.wakeLock.request).toHaveBeenCalledTimes(1);
  });

  it('SPEC-046-04-SC05 — a browser without Wake Lock, then one that refuses: nothing breaks, nothing in the console', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});

    fakeBrowser({ wakeLock: false });
    const without = screenKeeper(webScreenLock());
    without.want(true);
    await settle();
    without.want(false);
    await settle();

    const refusing = fakeBrowser({ refuse: true });
    const refused = screenKeeper(webScreenLock());
    refused.want(true);
    await settle();

    expect(refusing.wakeLock.request).toHaveBeenCalledTimes(1);
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
  });
});
