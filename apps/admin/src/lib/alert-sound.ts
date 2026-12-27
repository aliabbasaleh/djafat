/**
 * FEAT-049 (SPEC-049-03 R5, R6): the sound of a new delivery alert — two tones made by the browser
 * (Web Audio), no file. The model is `apps/restaurant/src/lib/sound.ts`, kept to what this console
 * uses. A browser plays nothing before a person's first click or key on the page: `primeOnGesture`
 * waits for it.
 */
let audio: AudioContext | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function context(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  if (!audio) {
    audio = new window.AudioContext();
    audio.onstatechange = notify;
  }
  return audio;
}

/** Whether the browser lets the sound play now. */
export const soundReady = (): boolean => audio?.state === 'running';

export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** To call from a click or a key: the browser refuses it otherwise. */
export function primeSound(): void {
  const ctx = context();
  if (ctx?.state === 'suspended') void ctx.resume().then(notify, notify);
}

/** Every click or key primes the sound, until the browser allows it. Returns the way to stop. */
export function primeOnGesture(
  target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
): () => void {
  const stop = () => {
    target.removeEventListener('click', primeSound);
    target.removeEventListener('keydown', primeSound);
    unsubscribe();
  };
  const unsubscribe = subscribeSound(() => {
    if (soundReady()) stop();
  });
  target.addEventListener('click', primeSound);
  target.addEventListener('keydown', primeSound);
  return stop;
}

function tone(ctx: AudioContext, at: number, frequency: number, seconds: number): void {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.25, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(at);
  oscillator.stop(at + seconds);
}

/** Two falling tones — an alert, not the restaurant's rising « nouvelle commande ». */
export function playAlert(): void {
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  tone(ctx, ctx.currentTime, 988, 0.18);
  tone(ctx, ctx.currentTime + 0.22, 740, 0.28);
}

const CHOICE = 'djafat.admin.alert-sound';

/** R6: on unless it was turned off on this computer. */
export function soundChosen(): boolean {
  try {
    return window.localStorage.getItem(CHOICE) !== '0';
  } catch {
    return true;
  }
}

export function chooseSound(on: boolean): void {
  try {
    window.localStorage.setItem(CHOICE, on ? '1' : '0');
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
}
