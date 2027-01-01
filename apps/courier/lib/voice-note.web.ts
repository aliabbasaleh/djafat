import type { CourierVoiceNote } from '@djafat/sdk';
import { noteUri } from './note-playback';

/** The one browser member used here: the app is typed for React Native, without the browser's own types. */
type BrowserAudio = new (src: string) => { play(): Promise<void>; pause(): void };

let playing: InstanceType<BrowserAudio> | null = null;

/** FEAT-018: the customer's voice note in the browser version. Rejects when it cannot be played. */
export async function playNote(note: CourierVoiceNote): Promise<void> {
  const AudioCtor = (globalThis as { Audio?: BrowserAudio }).Audio;
  if (!AudioCtor) throw new Error('No sound in this browser.');
  playing?.pause();
  playing = new AudioCtor(noteUri(note));
  await playing.play();
}
