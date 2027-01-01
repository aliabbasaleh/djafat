import type { CourierVoiceNote } from '@djafat/sdk';

/**
 * FEAT-051 (SPEC-051-07): the customer's ≤ 10 s voice note (FEAT-018, « portail bleu après la
 * boutique »), played on a phone as in the browser. Pure: `voice-note.ts` (phone) and
 * `voice-note.web.ts` (browser) bring the player.
 */
export const NOTE_TEXT = {
  removed: 'Le client a retiré sa note vocale.',
  unreadable: 'Impossible de lire la note vocale : réessayez, ou appelez le client.',
} as const;

/** The note as the players take it: the sound itself, no file written on the phone. */
export function noteUri(note: Pick<CourierVoiceNote, 'mime' | 'dataBase64'>): string {
  return `data:${note.mime};base64,${note.dataBase64}`;
}

/** The few members of `expo-audio`'s player used here. */
export interface NotePlayer {
  play(): void;
  addListener(
    event: 'playbackStatusUpdate',
    listener: (status: { readonly playing: boolean; readonly didJustFinish: boolean }) => void,
  ): { remove(): void };
}

/** A phone that cannot read the sound says nothing: without a sound after this long, it failed. */
export const NOTE_START_MS = 5_000;

/** Plays the note and answers once it is heard; rejects when the phone cannot play it. */
export function startNote(player: NotePlayer, timeoutMs: number = NOTE_START_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    const settle = (done: () => void): void => {
      clearTimeout(timer);
      subscription.remove();
      done();
    };
    const timer = setTimeout(
      () => settle(() => reject(new Error('The voice note did not start.'))),
      timeoutMs,
    );
    const subscription = player.addListener('playbackStatusUpdate', (status) => {
      if (status.playing || status.didJustFinish) settle(resolve);
    });
    player.play();
  });
}
