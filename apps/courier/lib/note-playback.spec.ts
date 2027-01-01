import { afterEach, describe, expect, it, vi } from 'vitest';
import { NOTE_START_MS, noteUri, startNote, type NotePlayer } from './note-playback';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-07: the voice note on a phone).

type Status = { readonly playing: boolean; readonly didJustFinish: boolean };

/** A phone's player: it plays when asked, and says what it does like `expo-audio`'s. */
function fakePlayer(onPlay: (say: (status: Status) => void) => void) {
  const listeners = new Set<(status: Status) => void>();
  const player: NotePlayer = {
    play: () => onPlay((status) => [...listeners].forEach((listener) => listener(status))),
    addListener: (_event, listener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    },
  };
  return { player, listeners };
}

afterEach(() => vi.useRealTimers());

describe('SPEC-051-07 — la note vocale du client sur le téléphone', () => {
  it('SPEC-051-07-SC01 — la note part telle quelle au lecteur, et la réponse vient quand on l’entend', async () => {
    expect(noteUri({ mime: 'audio/webm', dataBase64: 'AAAA' })).toBe('data:audio/webm;base64,AAAA');
    const { player, listeners } = fakePlayer((say) => {
      say({ playing: false, didJustFinish: false }); // it loads
      say({ playing: true, didJustFinish: false });
    });
    await expect(startNote(player)).resolves.toBeUndefined();
    expect(listeners.size).toBe(0);
  });

  it('SPEC-051-07-SC01 — une note très courte, déjà finie, a bien été entendue', async () => {
    const { player } = fakePlayer((say) => say({ playing: false, didJustFinish: true }));
    await expect(startNote(player)).resolves.toBeUndefined();
  });

  it('SPEC-051-07-SC02 — un téléphone qui ne sait pas la lire ne dit rien : un échec après 5 s', async () => {
    vi.useFakeTimers();
    const { player, listeners } = fakePlayer((say) =>
      say({ playing: false, didJustFinish: false }),
    );
    const started = startNote(player);
    const failed = expect(started).rejects.toThrow('did not start');
    await vi.advanceTimersByTimeAsync(NOTE_START_MS);
    await failed;
    expect(listeners.size).toBe(0);
  });
});
