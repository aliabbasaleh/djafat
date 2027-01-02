import { describe, expect, it } from 'vitest';
import type { CategoryType, ManagementCategory, ManagementProduct } from '@djafat/sdk';
import { dishCategories, foundCategories, placeOf } from './dish-category';
import { dishChanges, newDishInput } from './menu';

// FEAT-052 — docs/features/FEAT-052-inscriptions-et-categories (SPEC-052-01).

const TYPES: readonly CategoryType[] = [
  { key: 'grillades', label: 'Grillades', group: 'plats', icon: 'flame' },
  { key: 'pizzas', label: 'Pizzas', group: 'plats', icon: 'pizza' },
  { key: 'jus', label: 'Jus de fruits', group: 'boissons', icon: 'citrus' },
];
const dish = { id: 'p1', categoryId: 's-pizzas' } as unknown as ManagementProduct;
const section = (
  id: string,
  kind: string | null,
  name: string,
  products: readonly ManagementProduct[] = [dish],
): ManagementCategory => ({
  id,
  kind,
  name,
  icon: kind === null ? null : 'pizza',
  description: null,
  sortOrder: 0,
  isActive: true,
  products,
});

describe('SPEC-052-01 — la catégorie d’un plat', () => {
  it('SPEC-052-01-SC03 — toute la liste de DJAFAT, avec ses icônes, même pour un menu vide', () => {
    expect(dishCategories(TYPES, [])).toEqual([
      { value: 'type:grillades', label: 'Grillades', icon: 'flame', group: 'plats' },
      { value: 'type:pizzas', label: 'Pizzas', icon: 'pizza', group: 'plats' },
      { value: 'type:jus', label: 'Jus de fruits', icon: 'citrus', group: 'boissons' },
    ]);
  });

  it('SPEC-052-01-SC03 — une catégorie déjà au menu garde sa section ; une ancienne, ou masquée depuis, reste proposée à ce restaurant', () => {
    const list = dishCategories(TYPES, [
      section('s-pizzas', 'pizzas', 'Pizzas'),
      section('s-vieux', null, 'Nos braises'),
      section('s-masquee', 'glaces', 'Glaces'),
      section('s-vide', null, 'Ancienne, sans plat', []),
    ]);
    expect(list.map((c) => c.value)).toEqual([
      'type:grillades',
      's-pizzas',
      'type:jus',
      's-vieux',
      's-masquee',
    ]);
    expect(list.slice(3).every((c) => c.group === 'mine')).toBe(true);
  });

  it('SPEC-052-01-SC03 — l’API reçoit la clé de la liste, ou la section du restaurant', () => {
    expect(placeOf('type:pizzas')).toEqual({ kind: 'pizzas' });
    expect(placeOf('s-pizzas')).toEqual({ categoryId: 's-pizzas' });
    const form = {
      name: 'Margherita',
      description: '',
      price: '4 500',
      categoryId: 'type:pizzas',
      isAvailable: true,
      isActive: true,
    };
    expect(newDishInput(form)).toEqual({ kind: 'pizzas', name: 'Margherita', priceMinor: '4500' });
    const saved = {
      ...dish,
      name: 'Margherita',
      description: null,
      price: { minor: '4500', currency: 'XAF' },
      isActive: true,
    } as unknown as ManagementProduct;
    expect(dishChanges(saved, { ...form, categoryId: 's-pizzas' })).toEqual({});
    expect(dishChanges(saved, { ...form, categoryId: 'type:jus' })).toEqual({ kind: 'jus' });
  });

  it('SPEC-052-01-SC04 — la liste se cherche par le début des mots, groupe par groupe', () => {
    const list = dishCategories(TYPES, []);
    expect(foundCategories(list, '').map((g) => g.label)).toEqual(['Plats', 'Boissons']);
    expect(foundCategories(list, 'fru')).toEqual([
      { key: 'boissons', label: 'Boissons', categories: [list[2]] },
    ]);
    expect(foundCategories(list, 'sushi')).toEqual([]);
  });
});
