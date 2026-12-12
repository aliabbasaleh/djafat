import { Vibration } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import chime from '../assets/chime.wav';

/**
 * FEAT-033 (SPEC-033-03 R1, R4, FEAT-033-Q18, Q19): the offer's chime and vibration on a phone.
 * `assets/chime.wav` is DJAFAT's own two notes (880 then 1 175 Hz, the console's chime), played
 * by `expo-audio`; the vibration is React Native's (Android permission `VIBRATE`). WHEN to ring is
 * `ring.ts`; the browser version is `offer-alert.web.ts`.
 */

const VIBRATION_MS = 400;
let player: AudioPlayer | null = null;
/** Q19: it rings even when the iPhone is set to silent — set once, before the first chime. */
let audioMode: Promise<void> | null = null;

function chimePlayer(): AudioPlayer {
  // online, the courier is waiting for courses; other sounds (music) dip while it plays
  audioMode ??= setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: 'duckOthers',
    interruptionModeAndroid: 'duckOthers',
  }).catch(() => undefined);
  player ??= createAudioPlayer(chime);
  return player;
}

/** One ring: the vibration, and the chime from its start. Never throws (R4 « Erreurs »). */
export function playOfferAlert(): void {
  Vibration.vibrate(VIBRATION_MS);
  try {
    const sound = chimePlayer();
    void (audioMode ?? Promise.resolve())
      .then(() => sound.seekTo(0))
      .then(() => sound.play())
      .catch(() => undefined);
  } catch {
    // No sound on this phone: the vibration and the full-screen offer remain.
  }
}

/** On a phone the chime needs no gesture first (R4): nothing to listen for. */
export function listenForSoundGesture(): () => void {
  return () => undefined;
}
