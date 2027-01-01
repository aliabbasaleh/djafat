import { Vibration } from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import chime from '../assets/chime.wav';
import { soundReady } from './audio-mode';

/**
 * FEAT-033 (SPEC-033-03 R1, R4, FEAT-033-Q18, Q19): the offer's chime and vibration on a phone.
 * `assets/chime.wav` is DJAFAT's own two notes (880 then 1 175 Hz, the console's chime), played
 * by `expo-audio`; the vibration is React Native's (Android permission `VIBRATE`). WHEN to ring is
 * `ring.ts`; the browser version is `offer-alert.web.ts`.
 */

const VIBRATION_MS = 400;
let player: AudioPlayer | null = null;

/** One ring: the vibration, and the chime from its start. Never throws (R4 « Erreurs »). */
export function playOfferAlert(): void {
  Vibration.vibrate(VIBRATION_MS);
  try {
    // Q19: the mode is asked for before the player is made, as it always was.
    const ready = soundReady();
    player ??= createAudioPlayer(chime);
    const sound = player;
    void ready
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
