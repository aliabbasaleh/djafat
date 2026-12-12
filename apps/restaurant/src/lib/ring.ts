/**
 * FEAT-032 (SPEC-032-02 R2, R3): WHEN the new-order chime plays, pure. The console calls `ringStep` every
 * second and after every reading of the orders; it says whether to play the chime now.
 *
 * - a new order (an id not seen before) rings at once;
 * - while an order is still new, the chime comes back every 4 seconds — one ringing, however many orders;
 * - nothing new, or the sound off: silence (the ids are still remembered, so turning the sound on rings at
 *   once for the orders already waiting).
 */

export const RING_EVERY_MS = 4_000;

export interface RingState {
  /** The new orders seen at the last step. */
  readonly known: readonly string[];
  /** When the chime last played, or null. */
  readonly lastRingAt: number | null;
}

export const RING_START: RingState = { known: [], lastRingAt: null };

export interface RingInput {
  /** The orders waiting for an answer (`placed`). */
  readonly waiting: readonly string[];
  /** The sound is chosen AND the browser lets it play. */
  readonly soundOn: boolean;
  readonly now: number;
}

export function ringStep(state: RingState, input: RingInput): { ring: boolean; next: RingState } {
  const known = [...input.waiting];
  if (input.waiting.length === 0) return { ring: false, next: { known, lastRingAt: null } };
  if (!input.soundOn) return { ring: false, next: { known, lastRingAt: state.lastRingAt } };
  const arrived = input.waiting.some((id) => !state.known.includes(id));
  const due = state.lastRingAt === null || input.now - state.lastRingAt >= RING_EVERY_MS;
  if (arrived || due) return { ring: true, next: { known, lastRingAt: input.now } };
  return { ring: false, next: { known, lastRingAt: state.lastRingAt } };
}
