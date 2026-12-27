import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// FEAT-049 — docs/features/FEAT-049-admin-alertes-livraison (SPEC-049-03: the sound).

let gesture = false;
let tones = 0;

/** A browser's audio: it starts only during a person's gesture. */
class FakeAudio {
  state: 'suspended' | 'running' = 'suspended';
  onstatechange: (() => void) | null = null;
  currentTime = 0;
  destination = {};
  resume(): Promise<void> {
    if (gesture) {
      this.state = 'running';
      this.onstatechange?.();
    }
    return Promise.resolve();
  }
  createOscillator() {
    const start = () => (tones += 1);
    return { frequency: { setValueAtTime() {} }, connect() {}, start, stop() {} };
  }
  createGain() {
    const step = () => undefined;
    return {
      gain: {
        setValueAtTime: step,
        linearRampToValueAtTime: step,
        exponentialRampToValueAtTime: step,
      },
      connect: step,
    };
  }
}

function browser(kept = new Map<string, string>()) {
  vi.stubGlobal('window', {
    AudioContext: FakeAudio,
    localStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
    },
  });
  return kept;
}

describe('SPEC-049-03 — le son des alertes', () => {
  beforeEach(() => {
    vi.resetModules();
    gesture = false;
    tones = 0;
  });
  afterEach(() => vi.unstubAllGlobals());

  it('SPEC-049-03-SC04 — activé au départ ; coupé, il le reste après un rechargement ; remis', async () => {
    const kept = browser();
    const sound = await import('./alert-sound');
    expect(sound.soundChosen()).toBe(true);
    sound.chooseSound(false);
    vi.resetModules();
    browser(kept);
    const reloaded = await import('./alert-sound');
    expect(reloaded.soundChosen()).toBe(false);
    reloaded.chooseSound(true);
    expect(reloaded.soundChosen()).toBe(true);
  });

  it('SPEC-049-03 R6 — muet jusqu’au premier geste que le navigateur accepte, puis deux notes ; on n’écoute plus', async () => {
    browser();
    const sound = await import('./alert-sound');
    const page = new EventTarget();
    const remove = vi.spyOn(page, 'removeEventListener');
    sound.primeOnGesture(page);
    sound.playAlert();
    page.dispatchEvent(new Event('click')); // not a person's gesture
    await Promise.resolve();
    expect(sound.soundReady()).toBe(false);
    expect(tones).toBe(0);

    gesture = true;
    page.dispatchEvent(new Event('keydown'));
    await Promise.resolve();
    expect(sound.soundReady()).toBe(true);
    expect(remove.mock.calls.map(([type]) => type).sort()).toEqual(['click', 'keydown']);
    sound.playAlert();
    expect(tones).toBe(2);
  });

  it('SPEC-049-03 — sans Web Audio ni stockage : aucun son, aucune erreur', async () => {
    vi.stubGlobal('window', {
      get localStorage(): Storage {
        throw new Error('blocked');
      },
    });
    const sound = await import('./alert-sound');
    expect(() => {
      sound.primeSound();
      sound.playAlert();
      sound.chooseSound(false);
    }).not.toThrow();
    expect(sound.soundReady()).toBe(false);
    expect(sound.soundChosen()).toBe(true);
  });
});
