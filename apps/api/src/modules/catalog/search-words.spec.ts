import { describe, expect, it } from 'vitest';
import { searchWords, wordStartPattern } from './search-words';

describe('searchWords — les mots tapés (B-40)', () => {
  it('SPEC-027-02-SC10 — les mots, sans ponctuation ni espaces', () => {
    expect(searchWords('  poulet   brais ')).toEqual(['poulet', 'brais']);
    expect(searchWords("n'djam")).toEqual(['n', 'djam']);
    expect(searchWords('Bœuf, 4 fromages')).toEqual(['Bœuf', '4', 'fromages']);
    expect(searchWords('دجاج مشوي')).toEqual(['دجاج', 'مشوي']);
  });

  it('SPEC-027-02-SC12 — « % », « _ » et « \\ » ne sont jamais gardés ; rien que de la ponctuation : aucun mot', () => {
    expect(searchWords('100%_pur\\jus')).toEqual(['100', 'pur', 'jus']);
    expect(searchWords('% _ 🍗')).toEqual([]);
  });

  it('un « é » écrit en deux caractères est le même mot', () => {
    expect(searchWords('braise\u0301')).toEqual(['brais\u00e9']);
  });
});

describe('wordStartPattern — le début d’un mot, accents et apostrophes compris (B-40)', () => {
  /** The same pattern read by JavaScript; PostgreSQL itself is asked in `catalog.int.spec.ts`. */
  const finds = (word: string, name: string): boolean =>
    new RegExp(wordStartPattern(word).replace('[^[:alnum:]]', '[^\\p{L}\\p{N}]'), 'iu').test(name);

  it.each([
    ['pou', 'Poulet braisé', true],
    ['oulet', 'Poulet braisé', false],
    ['brais', 'Poulet braisé', true],
    ['BRAISE', 'Poulet braisé', true],
    ['the', 'Thé à la menthe', true],
    ['thé', 'The glacé', true],
  ])('SPEC-027-02-SC10 — « %s » dans « %s » : %s', (word, name, expected) => {
    expect(finds(word, name)).toBe(expected);
  });

  it.each(['b', 'bo', 'boe', 'boeuf', 'bœ', 'bœuf'])(
    'SPEC-027-02-SC11 — « %s » trouve « Brochettes de bœuf » et « Boeuf »',
    (word) => {
      expect(finds(word, 'Brochettes de bœuf')).toBe(true);
      expect(finds(word, 'Boeuf')).toBe(true);
    },
  );

  it.each(['n', 'djam', 'ndjam', 'ndj'])(
    'SPEC-027-02-SC11 — « %s » trouve « Pizza N’Djam », quelle que soit l’apostrophe',
    (word) => {
      expect(finds(word, "Pizza N'Djam")).toBe(true);
      expect(finds(word, 'Pizza N’Djam')).toBe(true);
    },
  );

  it('SPEC-027-02-SC11 — « jam » et « boi » ne trouvent ni « N’Djam » ni « bœuf »', () => {
    expect(finds('jam', "Pizza N'Djam")).toBe(false);
    expect(finds('boi', 'bœuf')).toBe(false);
  });

  it('un mot arabe garde ses lettres', () => {
    expect(finds('دجا', 'طبق دجاج')).toBe(true);
  });
});
