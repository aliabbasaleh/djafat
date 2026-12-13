import { Vibration } from 'react-native';

/**
 * FEAT-033 (SPEC-033-03 R1, R4, FEAT-033-Q18): the offer's chime and vibration in the browser
 * version — the console's two notes synthesized with Web Audio (`apps/restaurant/src/lib/sound.ts`),
 * nothing to download. A browser lets sound play only after a gesture: the first click or key in
 * the app opens it (`listenForSoundGesture`). The vibration goes through React Native Web
 * (`navigator.vibrate`), where the browser allows it.
 */

const VIBRATION_MS = 400;

/**
 * The few Web Audio and window members used here: the courier app is typed for React Native,
 * without the browser's own types (the same way `delivery.tsx` reaches `Audio`).
 */
interface WebAudioParam {
  setValueAtTime(value: number, time: number): void;
  linearRampToValueAtTime(value: number, time: number): void;
  exponentialRampToValueAtTime(value: number, time: number): void;
}
interface WebAudioNode {
  connect(destination: unknown): void;
}
interface WebOscillator extends WebAudioNode {
  type: string;
  readonly frequency: WebAudioParam;
  start(time: number): void;
  stop(time: number): void;
}
interface WebGain extends WebAudioNode {
  readonly gain: WebAudioParam;
}
interface WebAudioContext {
  readonly state: string;
  readonly currentTime: number;
  readonly destination: unknown;
  createOscillator(): WebOscillator;
  createGain(): WebGain;
  resume(): Promise<void>;
}
type WebAudioContextConstructor = new () => WebAudioContext;
interface BrowserWindow {
  readonly AudioContext?: WebAudioContextConstructor;
  readonly webkitAudioContext?: WebAudioContextConstructor;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

const browser = (globalThis as { window?: BrowserWindow }).window;
let audioCtx: WebAudioContext | null = null;

function context(): WebAudioContext | null {
  const Ctor = browser?.AudioContext ?? browser?.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx ??= new Ctor();
  return audioCtx;
}

function beep(ctx: WebAudioContext, startAt: number, frequency: number, durationSec: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(0.3, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + durationSec);
}

/** One ring: the vibration, and the chime if the browser lets it play. Never throws. */
export function playOfferAlert(): void {
  try {
    Vibration.vibrate(VIBRATION_MS);
  } catch {
    // a browser that refuses the vibration: the chime and the screen remain
  }
  const ctx = context();
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  beep(ctx, now, 880, 0.2);
  beep(ctx, now + 0.22, 1175, 0.38);
}

/**
 * R4: the first click or key anywhere in the app lets the chime play (it resumes the audio
 * context from inside the gesture). Listens until the browser allows it. Returns the way to stop.
 */
export function listenForSoundGesture(): () => void {
  const target = browser;
  if (!target) return () => undefined;
  const prime = () => {
    const ctx = context();
    if (ctx?.state === 'suspended') void ctx.resume().then(stopIfRunning, () => undefined);
    else stopIfRunning();
  };
  const stop = () => {
    target.removeEventListener('click', prime);
    target.removeEventListener('keydown', prime);
  };
  const stopIfRunning = () => {
    if (audioCtx?.state === 'running') stop();
  };
  target.addEventListener('click', prime);
  target.addEventListener('keydown', prime);
  return stop;
}
