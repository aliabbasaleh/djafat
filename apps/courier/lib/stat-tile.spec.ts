import { describe, expect, it } from 'vitest';
import { NARROW_SCREEN_PX, STAT_VALUE_LINES, statValueSize } from './stat-tile';

// Plan F-74 / audit FE-16 — the day's earnings tile at 360 px.

describe('F-74 — la tuile ne coupe plus le montant', () => {
  it('plus petit sous 380 px, comme avant au-dessus', () => {
    expect(statValueSize(360)).toBe(20);
    expect(statValueSize(NARROW_SCREEN_PX - 1)).toBe(20);
    expect(statValueSize(NARROW_SCREEN_PX)).toBe(24);
    expect(statValueSize(390)).toBe(24);
  });

  it('un montant long passe à la ligne plutôt que d’être coupé', () => {
    expect(STAT_VALUE_LINES).toBe(2);
  });
});
