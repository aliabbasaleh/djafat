import { describe, expect, it } from 'vitest';
import { CATEGORY_ICON_CHOICES } from './category-icon-choices.js';
import { categoryKeyOf, nameMatches } from './category-types.js';

describe('SPEC-052-01 — les catégories de DJAFAT', () => {
  it('SPEC-052-01-SC02 — cent icônes au choix, chacune une seule fois, chacune avec ses mots', () => {
    expect(CATEGORY_ICON_CHOICES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(CATEGORY_ICON_CHOICES.map((c) => c.key)).size).toBe(
      CATEGORY_ICON_CHOICES.length,
    );
    for (const { key, label } of CATEGORY_ICON_CHOICES) {
      expect(key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(label.trim()).not.toBe('');
    }
  });

  it('SPEC-052-01-SC07 — la clé d’une nouvelle catégorie vient de son nom', () => {
    expect(categoryKeyOf('Jus frais')).toBe('jus_frais');
    expect(categoryKeyOf('Œufs & omelettes')).toBe('oeufs_omelettes');
    expect(categoryKeyOf("  Glaces à l'eau ")).toBe('glaces_a_l_eau');
    expect(categoryKeyOf('مشويات')).toBe('categorie');
    expect(categoryKeyOf('a'.repeat(80))).toHaveLength(40);
  });

  it('SPEC-052-01-SC04 — un nom se trouve par le début de ses mots, accents à part', () => {
    expect(nameMatches('gri', 'Grillades')).toBe(true);
    expect(nameMatches('oeuf', 'Œufs et omelettes')).toBe(true);
    expect(nameMatches('ŒUFS', 'Œufs et omelettes')).toBe(true);
    expect(nameMatches('the cafe', 'Café et thé')).toBe(true);
    expect(nameMatches('illades', 'Grillades')).toBe(false);
    expect(nameMatches('  ', 'Grillades')).toBe(true);
  });
});
