import { describe, expect, it } from 'vitest';
import { foldText, highlightRange, mergeResults, suggest, suggestionsLabel } from './site-search';

const RESTAURANTS = [
  { id: 'r1', slug: 'chez-fatime', name: 'Chez Fatimé', availability: 'OPEN' },
  { id: 'r2', slug: 'le-sahel-grill', name: 'Le Sahel Grill', availability: 'OPEN' },
  { id: 'r3', slug: 'pizza-ndjam', name: "Pizza N'Djam", availability: 'CLOSED' },
  { id: 'r4', slug: 'snack-rapide', name: 'Snack Rapide', availability: 'PAUSED' },
];
const CATEGORIES = [
  { name: 'Boissons', restaurantCount: 2 },
  { name: 'Burgers', restaurantCount: 1 },
  { name: 'Desserts', restaurantCount: 1 },
  { name: 'Pizzas', restaurantCount: 1 },
  { name: 'Plats', restaurantCount: 1 },
  { name: 'Sandwichs', restaurantCount: 1 },
];
const names = (r: ReturnType<typeof suggest>) => ({
  restaurants: r?.restaurants.map((x) => x.name) ?? null,
  categories: r?.categories.map((x) => x.name) ?? null,
});

describe('site-search — les suggestions du site (FEAT-027)', () => {
  it('SPEC-027-02-SC01 — un bout de mot suffit, sans accents ni majuscules', () => {
    expect(names(suggest('piz', RESTAURANTS, CATEGORIES))).toEqual({
      restaurants: ["Pizza N'Djam"],
      categories: ['Pizzas'],
    });
    expect(names(suggest('fat', RESTAURANTS, CATEGORIES))).toEqual({
      restaurants: ['Chez Fatimé'],
      categories: [],
    });
    expect(names(suggest('FATIME', RESTAURANTS, CATEGORIES)).restaurants).toEqual(['Chez Fatimé']);
    expect(foldText('  Chez FATIMÉ ')).toBe('chez fatime');
  });

  it('SPEC-027-02-SC02 — rien avant deux caractères ; les espaces autour ne comptent pas', () => {
    expect(suggest('p', RESTAURANTS, CATEGORIES)).toBeNull();
    expect(suggest('  ', RESTAURANTS, CATEGORIES)).toBeNull();
    // « pi » starts « Pizza » and sits inside « Rapide »: both, the word that starts with it first
    expect(names(suggest(' pi ', RESTAURANTS, CATEGORIES))).toEqual({
      restaurants: ["Pizza N'Djam", 'Snack Rapide'],
      categories: ['Pizzas'],
    });
  });

  it('SPEC-027-02 R2 — un mot qui commence par le texte passe d’abord, puis l’ordre alphabétique ; 5 au plus', () => {
    expect(names(suggest('sa', RESTAURANTS, CATEGORIES))).toEqual({
      restaurants: ['Le Sahel Grill'],
      categories: ['Sandwichs'],
    });
    // both inside a word: alphabetical
    expect(names(suggest('ss', RESTAURANTS, CATEGORIES)).categories).toEqual([
      'Boissons',
      'Desserts',
    ]);
    const many = Array.from({ length: 8 }, (_, i) => ({ name: `Plat ${i}`, restaurantCount: 1 }));
    expect(suggest('plat', [], many)?.categories).toHaveLength(5);
  });

  it('SPEC-027-02-SC06 — rien trouvé : des listes vides, et une phrase', () => {
    expect(names(suggest('zzz', RESTAURANTS, CATEGORIES))).toEqual({
      restaurants: [],
      categories: [],
    });
    expect(suggestionsLabel(0)).toBe('Aucune suggestion');
    expect(suggestionsLabel(1)).toBe('1 suggestion');
    expect(suggestionsLabel(2)).toBe('2 suggestions');
  });

  it('SPEC-027-02-SC04, SPEC-027-02-SC05 — les résultats : ceux de l’API, puis les noms qui contiennent le texte', () => {
    // « fat »: the API finds nothing; the name does
    expect(mergeResults([], RESTAURANTS, 'fat').map((r) => r.name)).toEqual(['Chez Fatimé']);
    // « poulet »: the API finds two restaurants by their dishes; no name contains it
    const api = [RESTAURANTS[0]!, RESTAURANTS[3]!];
    expect(mergeResults(api, RESTAURANTS, 'poulet').map((r) => r.name)).toEqual([
      'Chez Fatimé',
      'Snack Rapide',
    ]);
    // never twice
    expect(mergeResults([RESTAURANTS[2]!], RESTAURANTS, 'piz').map((r) => r.id)).toEqual(['r3']);
  });
});

describe('FEAT-027-VIS03, VIS05 — le texte trouvé, souligné dans la suggestion', () => {
  const part = (name: string, query: string) => {
    const range = highlightRange(name, query);
    return range ? name.slice(range.start, range.end) : null;
  };

  it('SPEC-027-02 R2 — « piz » dans « Pizza N’Djam » et « Pizzas » : les trois premières lettres', () => {
    expect(highlightRange("Pizza N'Djam", 'piz')).toEqual({ start: 0, end: 3 });
    expect(part('Pizzas', 'piz')).toBe('Piz');
  });

  it('SPEC-027-02 R2 — sans tenir compte des accents ni des majuscules : « FATIME » souligne « Fatimé »', () => {
    expect(highlightRange('Chez Fatimé', 'FATIME')).toEqual({ start: 5, end: 11 });
    expect(part('Chez Fatimé', '  fat ')).toBe('Fat');
  });

  it('SPEC-027-02 R2 — le début d’un mot d’abord, sinon la première place ; absent : rien', () => {
    expect(part('Bagra Grill', 'gr')).toBe('Gr');
    expect(highlightRange('Bagra Grill', 'gr')).toEqual({ start: 6, end: 8 });
    expect(part('Snack Rapide', 'pi')).toBe('pi');
    expect(highlightRange('Snack Rapide', 'zz')).toBeNull();
    expect(highlightRange('Snack Rapide', '   ')).toBeNull();
  });
});
