import { describe, expect, it } from 'vitest';
import { minimumState, minimumTexts } from './minimum';

/** `formatCurrency` puts a narrow no-break space in « 5 000 FCFA ». */
const plain = (text: string) => text.replace(/\s/gu, ' ');

describe('minimum — le minimum de commande du restaurant (FEAT-041)', () => {
  it('SPEC-041-03-SC05 — 4 500 FCFA pour 5 000 : « Plus que 500 FCFA », « Il manque 500 FCFA »', () => {
    const state = minimumState(4500n, 5000n);
    expect(state).toEqual({ minOrderMinor: 5000n, missingMinor: 500n, reachedPercent: 90 });
    const texts = minimumTexts(state!, 'XAF');
    expect(plain(texts.label)).toBe('Minimum de commande : 5 000 FCFA');
    expect(plain(texts.hint)).toBe('Plus que 500 FCFA pour le minimum.');
    expect(plain(texts.missing)).toBe('Il manque 500 FCFA');
  });

  it('SPEC-041-03-SC05 — panier vide : 0 % atteint, tout manque', () => {
    expect(minimumState(0n, 5000n)).toEqual({
      minOrderMinor: 5000n,
      missingMinor: 5000n,
      reachedPercent: 0,
    });
  });

  it('SPEC-041-03-SC06 — au minimum ou au-dessus, rien ne bloque', () => {
    expect(minimumState(5000n, 5000n)).toBeNull();
    expect(minimumState(9000n, 5000n)).toBeNull();
  });

  it('SPEC-041-03-SC07 — `minOrder` à 0 ou illisible : pas de barre', () => {
    expect(minimumState(1000n, 0n)).toBeNull();
    expect(minimumState(1000n, null)).toBeNull();
    expect(minimumState(1000n, undefined)).toBeNull();
  });
});
