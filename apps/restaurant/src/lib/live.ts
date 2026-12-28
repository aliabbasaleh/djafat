import type { Connectivity } from '@djafat/sdk';
import type { RealtimeStatus } from './realtime';

export interface LiveView {
  readonly label: string;
  /** Green, only while the orders really arrive live. */
  readonly on: boolean;
}

/**
 * SPEC-032-01 R8: the connection, on the order board. SPEC-048-04 R5: while the offline banner
 * shows, « Hors ligne » and nothing more: a cut takes the live socket up to 45 s to notice, and
 * the reading every 20 s gets no answer either.
 */
export function liveView(live: RealtimeStatus, connectivity: Connectivity): LiveView {
  if (connectivity === 'offline') return { label: 'Hors ligne', on: false };
  if (live === 'live') return { label: 'En direct', on: true };
  if (live === 'connecting') return { label: 'Connexion…', on: false };
  return { label: 'Hors ligne — mise à jour toutes les 20 s', on: false };
}
