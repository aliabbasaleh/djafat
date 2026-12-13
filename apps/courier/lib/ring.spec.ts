import { describe, expect, it } from 'vitest';
import { RING_START, ringStep, type RingState } from './ring';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-03: the ring, every 4 s).

/** Runs the steps the app makes once a second; returns the seconds at which it rang. */
function run(
  waitingAt: (second: number) => string | null,
  seconds: number,
  start: RingState = RING_START,
): number[] {
  let state = start;
  const rang: number[] = [];
  for (let second = 0; second <= seconds; second += 1) {
    const step = ringStep(state, { waitingOfferId: waitingAt(second), now: second * 1000 });
    if (step.ring) rang.push(second);
    state = step.next;
  }
  return rang;
}

describe('SPEC-033-03 — la sonnerie et la vibration d’une offre', () => {
  it('SPEC-033-03-SC01 — à 0 s, 4 s, 8 s, et rien entre', () => {
    expect(run(() => 'o1', 9)).toEqual([0, 4, 8]);
  });

  it('SPEC-033-03-SC01 — des secondes qui dérivent (999 ms) : toujours toutes les 4 s, jamais 5', () => {
    let state = RING_START;
    const rang: number[] = [];
    for (let step = 0; step <= 12; step += 1) {
      const now = step * 999;
      const next = ringStep(state, { waitingOfferId: 'o1', now });
      if (next.ring) rang.push(now);
      state = next.next;
    }
    expect(rang).toEqual([0, 3996, 7992, 11988]);
  });

  it('SPEC-033-03-SC02 — acceptée, refusée, expirée ou disparue : plus rien', () => {
    // the offer stops waiting at 2 s (answered, expired or gone: nothing waits any more)
    expect(run((s) => (s < 2 ? 'o1' : null), 12)).toEqual([0]);
    // nothing waiting: never a ring, and the state forgets the offer
    expect(ringStep(RING_START, { waitingOfferId: null, now: 0 })).toEqual({
      ring: false,
      next: RING_START,
    });
  });

  it('SPEC-033-03-SC03 — une autre offre, 1 s après la première : elle sonne tout de suite', () => {
    expect(run((s) => (s === 0 ? 'o1' : 'o2'), 5)).toEqual([0, 1, 5]);
  });
});
