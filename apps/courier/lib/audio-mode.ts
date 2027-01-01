import { setAudioModeAsync } from 'expo-audio';

/**
 * How the app's sounds play on a phone (the offer's chime, the customer's voice note): even when
 * the iPhone is set to silent (FEAT-033-Q19), other sounds (music) dipping meanwhile. Set once,
 * before the first sound; a phone that refuses it plays anyway.
 */
let mode: Promise<void> | null = null;

export function soundReady(): Promise<void> {
  mode ??= setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: 'duckOthers',
    interruptionModeAndroid: 'duckOthers',
  }).catch(() => undefined);
  return mode;
}
