/**
 * FEAT-033 (SPEC-033-03 R1-R3): WHEN the offer rings, pure — the same rhythm as a new order in the
 * restaurant console (`apps/restaurant/src/lib/ring.ts`, FEAT-033-Q13), for one offer at a time.
 * The app calls `ringStep` every second while an offer is there and after every reading; it says
 * whether to ring (chime and vibration) now.
 *
 * - an offer not rung yet (a new id) rings at once;
 * - while it still waits, it rings again every 4 seconds;
 * - nothing waiting (answered, expired, gone, or the answer being sent): silence.
 */

export const RING_EVERY_MS = 4_000;
/**
 * The app steps once a second, and timers drift by a few milliseconds: a fourth step that comes at
 * 3 999 ms must still ring, or the chime would wait a whole extra second (seen in Chrome: 4.8 s).
 */
export const TIMER_SLACK_MS = 300;

export interface RingState {
  /** The offer rung last, or null. */
  readonly offerId: string | null;
  /** When it last rang, or null. */
  readonly lastRingAt: number | null;
}

export const RING_START: RingState = { offerId: null, lastRingAt: null };

export function ringStep(
  state: RingState,
  input: { readonly waitingOfferId: string | null; readonly now: number },
): { ring: boolean; next: RingState } {
  if (input.waitingOfferId === null) return { ring: false, next: RING_START };
  const fresh = input.waitingOfferId !== state.offerId;
  const due =
    state.lastRingAt === null || input.now - state.lastRingAt >= RING_EVERY_MS - TIMER_SLACK_MS;
  if (fresh || due) {
    return { ring: true, next: { offerId: input.waitingOfferId, lastRingAt: input.now } };
  }
  return { ring: false, next: state };
}
