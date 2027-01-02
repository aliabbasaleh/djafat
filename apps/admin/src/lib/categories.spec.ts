import { describe, expect, it } from 'vitest';
import { CATEGORY_ICON_CHOICES, type AdminCategoryType } from '@djafat/sdk';
import { CATEGORY_ICONS } from '@djafat/tokens/category-icons';
import {
  categoryForm,
  categoryInput,
  categoryProblems,
  categoryRows,
  usedByText,
} from './categories';

// FEAT-052 — docs/features/FEAT-052-inscriptions-et-categories (SPEC-052-01).

const category = (key: string, label: string, group: string): AdminCategoryType => ({
  key,
  label,
  group,
  icon: 'pizza',
  active: true,
  restaurantCount: 0,
});

describe('SPEC-052-01 — « Catégories » de la console', () => {
  it('SPEC-052-01-SC02 — chaque icône proposée a son dessin, et l’inverse', () => {
    expect(CATEGORY_ICON_CHOICES.map((choice) => choice.key).sort()).toEqual(
      Object.keys(CATEGORY_ICONS).sort(),
    );
  });

  it('SPEC-052-01-SC07 — le nom et l’icône sont demandés avant l’envoi', () => {
    const empty = categoryForm(null);
    expect(categoryInput(empty)).toBeNull();
    expect(categoryProblems(empty)).toEqual({
      label: 'Écrivez le nom, au moins 2 caractères.',
      icon: 'Choisissez une icône.',
    });
    expect(categoryProblems({ ...empty, label: 'x'.repeat(41) }).label).toBe(
      'Au plus 40 caractères.',
    );
    expect(categoryInput({ label: ' Jus frais ', group: 'boissons', icon: 'citrus' })).toEqual({
      label: 'Jus frais',
      group: 'boissons',
      icon: 'citrus',
    });
  });

  it('SPEC-052-01-SC08 — une catégorie ouverte pour être modifiée garde ses valeurs', () => {
    expect(categoryForm(category('jus', 'Jus de fruits', 'boissons'))).toEqual({
      label: 'Jus de fruits',
      group: 'boissons',
      icon: 'pizza',
    });
  });

  it('SPEC-052-01-SC04 — la liste par groupe, cherchée par le début des mots', () => {
    const list = [
      category('pizzas', 'Pizzas', 'plats'),
      category('jus', 'Jus de fruits', 'boissons'),
    ];
    expect(categoryRows(list, '').map((g) => g.label)).toEqual(['Plats', 'Boissons']);
    expect(categoryRows(list, 'piz').flatMap((g) => g.categories.map((c) => c.key))).toEqual([
      'pizzas',
    ]);
    expect([0, 1, 4].map(usedByText)).toEqual([
      'aucun restaurant',
      '1 restaurant',
      '4 restaurants',
    ]);
  });
});
