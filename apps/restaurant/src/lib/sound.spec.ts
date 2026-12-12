import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Whether the browser counts the current event as a person's gesture (user activation). */
let activation = false;

/** A browser's audio context that starts only during a person's gesture, as browsers do. */
class GestureAudioContext {
  state: 'suspended' | 'running' = 'suspended';
  onstatechange: (() => void) | null = null;
  resume(): Promise<void> {
    if (activation) {
      this.state = 'running';
      this.onstatechange?.();
    }
    return Promise.resolve();
  }
}

/** A browser's audio context: suspended until a gesture lets it run. */
class FakeAudioContext {
  state: 'suspended' | 'running' = 'suspended';
  onstatechange: (() => void) | null = null;
  resume(): Promise<void> {
    this.state = 'running';
    this.onstatechange?.();
    return Promise.resolve();
  }
}

describe('SPEC-032-02 — le son de la console', () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('SPEC-032-02-SC07 — le son choisi, console rechargée : « Son coupé » et sa ligne ; après un toucher, « Son activé »', async () => {
    vi.stubGlobal('window', { AudioContext: FakeAudioContext });
    const sound = await import('./sound');
    const told = vi.fn();
    sound.subscribeSound(told);

    expect(sound.soundReady()).toBe(false);
    expect(sound.soundView(true, sound.soundReady())).toEqual({
      on: false,
      label: 'Son coupé',
      notice: true,
    });

    sound.primeSound(); // the first touch anywhere in the console
    await Promise.resolve();

    expect(told).toHaveBeenCalled();
    expect(sound.soundReady()).toBe(true);
    expect(sound.soundView(true, sound.soundReady())).toEqual({
      on: true,
      label: 'Son activé',
      notice: false,
    });
  });

  it('SPEC-032-02 R4 — le son non choisi reste « Son coupé », même permis par le navigateur', async () => {
    vi.stubGlobal('window', { AudioContext: FakeAudioContext });
    const sound = await import('./sound');
    expect(sound.soundView(false, true)).toEqual({ on: false, label: 'Son coupé', notice: true });
  });

  it('SPEC-032-02 — un navigateur sans Web Audio : « Son coupé », jamais d’erreur', async () => {
    vi.stubGlobal('window', {});
    const sound = await import('./sound');
    expect(() => sound.primeSound()).not.toThrow();
    expect(() => sound.playNewOrderChime()).not.toThrow();
    expect(sound.soundView(true, sound.soundReady()).label).toBe('Son coupé');
  });
});

describe('SPEC-032-02 R4 — le premier toucher, n’importe où', () => {
  beforeEach(() => {
    vi.resetModules();
    activation = false;
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('SPEC-032-02-SC07 — sur un écran tactile : le doigt posé ne compte pas, le toucher (le clic qui suit) rend le son possible ; on écoute jusqu’à ce qu’il le soit', async () => {
    vi.stubGlobal('window', { AudioContext: GestureAudioContext });
    const sound = await import('./sound');
    const page = new EventTarget();
    sound.primeOnGesture(page);

    page.dispatchEvent(new Event('pointerdown')); // the finger lands: not a gesture yet for a touch
    await Promise.resolve();
    expect(sound.soundReady()).toBe(false);

    page.dispatchEvent(new Event('click')); // a click the browser does not count (no activation)
    await Promise.resolve();
    expect(sound.soundReady()).toBe(false);

    activation = true; // the finger lifts: the browser grants the gesture, the click follows
    page.dispatchEvent(new Event('click'));
    await Promise.resolve();
    expect(sound.soundReady()).toBe(true);
    expect(sound.soundView(true, sound.soundReady()).label).toBe('Son activé');
  });

  it('SPEC-032-02 R4 — une touche du clavier aussi ; ensuite on n’écoute plus', async () => {
    vi.stubGlobal('window', { AudioContext: GestureAudioContext });
    const sound = await import('./sound');
    const page = new EventTarget();
    const removed: string[] = [];
    const watched = {
      addEventListener: page.addEventListener.bind(page),
      removeEventListener: (type: string, listener: EventListenerOrEventListenerObject | null) => {
        removed.push(type);
        page.removeEventListener(type, listener);
      },
    };
    sound.primeOnGesture(watched);
    activation = true;
    page.dispatchEvent(new Event('keydown'));
    await Promise.resolve();
    expect(sound.soundReady()).toBe(true);
    expect(removed.sort()).toEqual(['click', 'keydown']);
  });
});
