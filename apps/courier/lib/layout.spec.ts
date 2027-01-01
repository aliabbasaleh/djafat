import { describe, expect, it } from 'vitest';
import { PAGE_MAX, navKind, navWidth, pageLayout } from './layout';

/** FEAT-052 (SPEC-052-05): the courier's screens on a phone, a tablet and a computer. */
describe('la largeur des écrans du livreur', () => {
  it('SPEC-052-05-SC01 — les onglets en bas sous 905 px, une colonne étroite jusqu’à 1239 px, le menu entier ensuite', () => {
    expect([320, 390, 768, 904].map(navKind)).toEqual(['tabs', 'tabs', 'tabs', 'tabs']);
    expect([905, 1024, 1239].map(navKind)).toEqual(['rail', 'rail', 'rail']);
    expect([1240, 1366, 1920].map(navKind)).toEqual(['menu', 'menu', 'menu']);
    expect([390, 1024, 1366].map(navWidth)).toEqual([0, 96, 256]);
  });

  it('SPEC-052-05-SC02 — un téléphone : une colonne, une carte par ligne, 16 px de marge', () => {
    for (const width of [320, 360, 390, 430]) {
      expect(pageLayout(width)).toEqual({
        gutter: 16,
        content: width - 32,
        split: false,
        cards: 1,
      });
    }
  });

  it('SPEC-052-05-SC02 — une tablette : deux cartes par ligne, et deux colonnes dès qu’elles tiennent', () => {
    expect(pageLayout(600)).toMatchObject({ gutter: 24, split: false, cards: 2 });
    expect(pageLayout(768)).toMatchObject({ content: 720, split: true, cards: 2 });
  });

  it('SPEC-052-05-SC02 — un ordinateur : deux colonnes à côté du menu, la page de 1 200 px au plus', () => {
    for (const width of [905, 1024, 1240, 1366, 1440]) {
      const page = pageLayout(width, navWidth(width));
      expect(page.split).toBe(true);
      expect(page.content + 2 * page.gutter + navWidth(width)).toBeLessThanOrEqual(width);
    }
    expect(pageLayout(1366, 256)).toMatchObject({ gutter: 32, content: 1046, cards: 3 });
    expect(pageLayout(2560, 256).content).toBe(PAGE_MAX);
  });
});
