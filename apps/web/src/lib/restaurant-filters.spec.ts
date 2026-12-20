import { describe, expect, it } from 'vitest';
import {
  SORT_CHOICES,
  categoryHref,
  hasFilters,
  isCategorySelected,
  listHref,
  openNowHref,
  parseSort,
  sortHref,
  sortLabel,
} from './restaurant-filters';

describe('SPEC-043-04 — les liens des filtres de la liste', () => {
  it('SPEC-043-04-SC02 — « Ouvert maintenant » met openNow=true en gardant le tri, puis l’enlève', () => {
    expect(openNowHref({ openNow: false, sort: 'rating' })).toBe(
      '/restaurants?openNow=true&sort=rating',
    );
    expect(openNowHref({ openNow: true, sort: 'rating' })).toBe('/restaurants?sort=rating');
  });

  it('SPEC-043-04-SC03 — les quatre tris, dans l’ordre, et « Recommandés » par défaut', () => {
    expect(SORT_CHOICES.map((choice) => choice.label)).toEqual([
      'Recommandés',
      'Mieux notés',
      'Plus rapides',
      'Nom (A → Z)',
    ]);
    expect(SORT_CHOICES.map((choice) => choice.value)).toEqual([
      'recommended',
      'rating',
      'delivery_time',
      'name',
    ]);
    expect(sortLabel(undefined)).toBe('Recommandés');
    expect(sortLabel('rating')).toBe('Mieux notés');
    expect(sortLabel('name')).toBe('Nom (A → Z)');
  });

  it('SPEC-043-04-SC03 — choisir un tri le met dans l’adresse ; « Recommandés » l’enlève', () => {
    expect(sortHref({ openNow: false }, 'rating')).toBe('/restaurants?sort=rating');
    expect(sortHref({ openNow: true, search: 'grill', sort: 'rating' }, 'recommended')).toBe(
      '/restaurants?openNow=true&search=grill',
    );
  });

  it('SPEC-043-04-SC05 — une catégorie remplace la recherche par son nom et garde « Ouvert maintenant »', () => {
    expect(categoryHref({ openNow: true, search: 'poulet' }, 'Pizzas')).toBe(
      '/restaurants?openNow=true&search=Pizzas',
    );
    expect(isCategorySelected({ openNow: true, search: 'Pizzas' }, 'Pizzas')).toBe(true);
  });

  it('SPEC-043-04 « Erreurs » — la catégorie n’est choisie que pour son nom exact', () => {
    expect(isCategorySelected({ openNow: false, search: 'pizzas' }, 'Pizzas')).toBe(false);
    expect(isCategorySelected({ openNow: false, search: 'Pizza' }, 'Pizzas')).toBe(false);
    expect(isCategorySelected({ openNow: false }, 'Pizzas')).toBe(false);
  });

  it('SPEC-043-04-SC06 — toucher la catégorie choisie retire la recherche et garde le tri', () => {
    expect(categoryHref({ openNow: false, search: 'Pizzas', sort: 'name' }, 'Pizzas')).toBe(
      '/restaurants?sort=name',
    );
  });

  it('SPEC-043-04 point 7 (Q20) — un lien de filtre revient à la page 1 ; sans filtre : /restaurants', () => {
    expect(listHref({ openNow: false })).toBe('/restaurants');
    for (const href of [
      openNowHref({ openNow: false, sort: 'rating' }),
      sortHref({ openNow: true }, 'name'),
      categoryHref({ openNow: false }, 'Pizzas'),
    ]) {
      expect(new URL(href, 'https://djafat.test').searchParams.has('page')).toBe(false);
    }
  });

  it('SPEC-043-04 (Q26) — un nom de catégorie est encodé dans l’adresse', () => {
    const href = categoryHref({ openNow: false }, 'Plats & sauces');
    expect(new URL(href, 'https://djafat.test').searchParams.get('search')).toBe('Plats & sauces');
    expect(new URL(href, 'https://djafat.test').searchParams.has(' sauces')).toBe(false);
  });

  it('SPEC-043-04 R1 — une valeur de tri inconnue vaut « Recommandés »', () => {
    expect(parseSort('rating')).toBe('rating');
    expect(parseSort('delivery_time')).toBe('delivery_time');
    expect(parseSort('cheapest')).toBeUndefined();
    expect(parseSort(undefined)).toBeUndefined();
  });

  it('SPEC-043-04 point 8 — une recherche, « Ouvert maintenant » ou un tri autre que « Recommandés » sont des filtres', () => {
    expect(hasFilters({ openNow: false })).toBe(false);
    expect(hasFilters({ openNow: false, sort: 'recommended' })).toBe(false);
    expect(hasFilters({ openNow: true })).toBe(true);
    expect(hasFilters({ openNow: false, search: 'zzz' })).toBe(true);
    expect(hasFilters({ openNow: false, sort: 'name' })).toBe(true);
  });
});
