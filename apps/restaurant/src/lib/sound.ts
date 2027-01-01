/**
 * The new-order chime (Bloc 10, docs/33 §order-board "+ son"). A synthesized
 * two-tone beep via the Web Audio API — no audio asset to ship, host, or get
 * blocked. Browsers require a user gesture before any audio context may
 * produce sound: `primeSound` is called from a press (« Activer le son », or
 * the console's first touch when the sound is chosen — FEAT-032, SPEC-032-02 R4).
 */
let audioCtx: AudioContext | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
    audioCtx.onstatechange = notify;
  }
  return audioCtx;
}

function beep(ctx: AudioContext, startAt: number, frequency: number, durationSec: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(0.25, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + durationSec);
}

/** Resumes/creates the audio context — call this directly from a press to satisfy the browser's user-gesture requirement. */
export function primeSound(): void {
  const ctx = getContext();
  if (ctx?.state === 'suspended') void ctx.resume().then(notify, notify);
  else notify();
}

/** FEAT-032 (SPEC-032-02 R4): whether the browser lets the chime play now (a gesture happened). */
export function soundReady(): boolean {
  return audioCtx?.state === 'running';
}

/** FEAT-032: tells `listener` when the browser starts or stops letting the chime play. */
export function subscribeSound(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Plays the "new order" chime — a no-op if the browser blocked audio (no prior user gesture) or has no Web Audio support. */
export function playNewOrderChime(): void {
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  beep(ctx, now, 880, 0.15);
  beep(ctx, now + 0.18, 1175, 0.2);
}

/**
 * FEAT-051 (SPEC-051-04 R2): an order was cancelled — three falling tones, never taken for the rising « nouvelle
 * commande ». `afterSec`: later, when that chime plays at the same moment.
 */
export function playCancelledChime(afterSec = 0): void {
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime + afterSec;
  beep(ctx, now, 784, 0.18);
  beep(ctx, now + 0.22, 587, 0.18);
  beep(ctx, now + 0.44, 392, 0.4);
}

export interface SoundView {
  readonly on: boolean;
  readonly label: 'Son activé' | 'Son coupé';
  /** The line « Son coupé : vous n’entendrez pas les nouvelles commandes. » (R5). */
  readonly notice: boolean;
}

/** FEAT-032 (SPEC-032-02 R4, R5): on only when chosen on this device and allowed by the browser. */
export function soundView(chosen: boolean, ready: boolean): SoundView {
  const on = chosen && ready;
  return { on, label: on ? 'Son activé' : 'Son coupé', notice: !on };
}

/**
 * FEAT-032 (SPEC-032-02 R4): the sound chosen, the first click or key anywhere in the console lets it play. A click
 * comes after a touch's own gesture (a touch counts on `pointerup`, never on `pointerdown`), and window listeners
 * run after the page's own handlers — a click on « Son coupé » keeps its meaning. It listens until the browser
 * allows the sound, not just once. Returns the way to stop listening.
 */
export function primeOnGesture(
  target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
): () => void {
  let done = false;
  const prime = () => primeSound();
  const stop = () => {
    if (done) return;
    done = true;
    target.removeEventListener('click', prime);
    target.removeEventListener('keydown', prime);
    unsubscribe();
  };
  const unsubscribe = subscribeSound(() => {
    if (soundReady()) stop();
  });
  target.addEventListener('click', prime);
  target.addEventListener('keydown', prime);
  return stop;
}
