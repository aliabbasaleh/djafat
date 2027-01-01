import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import type { CourierVoiceNote } from '@djafat/sdk';
import { soundReady } from './audio-mode';
import { noteUri, startNote } from './note-playback';

let player: AudioPlayer | null = null;

/**
 * FEAT-051 (SPEC-051-07): the customer's voice note on a phone, by `expo-audio` — the player reads
 * the `data:` address itself, so nothing is written on the phone. Pressed again, it starts over.
 * Rejects when the phone cannot play it. The browser version is `voice-note.web.ts`.
 */
export async function playNote(note: CourierVoiceNote): Promise<void> {
  await soundReady();
  player?.pause();
  player?.remove();
  player = createAudioPlayer({ uri: noteUri(note) });
  await startNote(player);
}
