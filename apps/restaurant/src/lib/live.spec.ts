import { describe, expect, it } from 'vitest';
import { liveView } from './live';

describe('liveView — the connection, on the order board (SPEC-032-01 R8, SPEC-048-04 R5)', () => {
  it('SPEC-048-04-SC05 — under the banner: « Hors ligne », whatever the live socket believes', () => {
    for (const live of ['live', 'connecting', 'offline'] as const) {
      expect(liveView(live, 'offline')).toEqual({ label: 'Hors ligne', on: false });
    }
  });

  it('SPEC-048-04-SC05 — DJAFAT reachable: the words of before', () => {
    for (const connectivity of ['online', 'back'] as const) {
      expect(liveView('live', connectivity)).toEqual({ label: 'En direct', on: true });
      expect(liveView('connecting', connectivity)).toEqual({ label: 'Connexion…', on: false });
      expect(liveView('offline', connectivity)).toEqual({
        label: 'Hors ligne — mise à jour toutes les 20 s',
        on: false,
      });
    }
  });
});
