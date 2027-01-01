import { describe, expect, it } from 'vitest';
import { CANCEL_RING_EVERY_MS, RING_START, ringStep, type RingState } from './ring';

/** Runs the console's one-second steps from `from` to `to` (seconds), and returns when the chime played. */
function run(
  steps: { at: number; waiting: string[]; soundOn?: boolean }[],
  until: number,
  start: RingState = RING_START,
): number[] {
  let state = start;
  const rings: number[] = [];
  let waiting: string[] = [];
  let soundOn = true;
  for (let t = 0; t <= until; t += 1) {
    const change = steps.find((s) => s.at === t);
    if (change) {
      waiting = change.waiting;
      soundOn = change.soundOn ?? soundOn;
    }
    const { ring, next } = ringStep(state, { waiting, soundOn, now: t * 1000 });
    if (ring) rings.push(t);
    state = next;
  }
  return rings;
}

describe('SPEC-032-02 — la sonnerie', () => {
  it('SPEC-032-02-SC01 — une commande nouvelle sonne tout de suite, puis 4 s et 8 s après, tant qu’elle reste nouvelle', () => {
    expect(
      run(
        [
          { at: 0, waiting: [] },
          { at: 2, waiting: ['a'] },
        ],
        10,
      ),
    ).toEqual([2, 6, 10]);
  });

  it('SPEC-032-02-SC02 — acceptée : plus aucun tintement', () => {
    expect(
      run(
        [
          { at: 0, waiting: ['a'] },
          { at: 5, waiting: [] },
        ],
        20,
      ),
    ).toEqual([0, 4]);
  });

  it('SPEC-032-02-SC03 — traitée sur un autre appareil : la lecture suivante l’arrête (même chose qu’acceptée ici)', () => {
    expect(
      run(
        [
          { at: 0, waiting: ['a'] },
          { at: 9, waiting: [] },
        ],
        30,
      ),
    ).toEqual([0, 4, 8]);
  });

  it('SPEC-032-02-SC04 — deux nouvelles : une seule sonnerie (0, 4, 8 s) ; une troisième sonne tout de suite', () => {
    expect(run([{ at: 0, waiting: ['a', 'b'] }], 8)).toEqual([0, 4, 8]);
    expect(
      run(
        [
          { at: 0, waiting: ['a', 'b'] },
          { at: 5, waiting: ['a', 'b', 'c'] },
        ],
        10,
      ),
    ).toEqual([0, 4, 5, 9]);
  });

  it('SPEC-032-02-SC05 — son coupé : rien ne sonne ; activé ensuite, la commande qui attend sonne tout de suite', () => {
    expect(run([{ at: 0, waiting: ['a'], soundOn: false }], 12)).toEqual([]);
    expect(
      run(
        [
          { at: 0, waiting: ['a'], soundOn: false },
          { at: 6, waiting: ['a'], soundOn: true },
        ],
        10,
      ),
    ).toEqual([6, 10]);
  });

  // FEAT-051 (SPEC-051-04 R2): a cancelled order rings by the same rule, more slowly.
  it('SPEC-051-04-SC07 — une commande annulée : tout de suite, puis toutes les 10 s, jusqu’à « Vu »', () => {
    let state: RingState = RING_START;
    const rings: number[] = [];
    for (let t = 0; t <= 30; t += 1) {
      const waiting = t < 3 || t >= 25 ? [] : ['cancelled:a'];
      const step = ringStep(state, { waiting, soundOn: true, now: t * 1000 }, CANCEL_RING_EVERY_MS);
      if (step.ring) rings.push(t);
      state = step.next;
    }
    expect(rings).toEqual([3, 13, 23]);
  });
});
