import { describe, expect, it } from 'vitest';
import type { MenuCategoryWithProducts, ProductSummary } from '@djafat/sdk';
import {
  MENU_SEARCH_MAX,
  acceptsOrders,
  categoryAnchor,
  cleanMenuQuery,
  closedNotice,
  filterMenu,
  nonEmptyCategories,
  searchResultText,
  sectionBeingRead,
} from './menu-view';

const money = (minor: string) => ({ minor, currency: 'XAF' });
const dish = (id: string, name: string, description: string | null = null): ProductSummary => ({
  id,
  slug: id,
  name,
  description,
  imageUrl: null,
  price: money('2000'),
  isAvailable: true,
  hasOptions: false,
});
const category = (
  id: string,
  name: string,
  products: ProductSummary[],
): MenuCategoryWithProducts => ({
  id,
  name,
  description: null,
  imageUrl: null,
  kind: null,
  icon: null,
  sortOrder: 0,
  products,
});

const MENU = [
  category('grill', 'Grillades', [
    dish('p1', 'Poulet braisé', 'Demi ou entier'),
    dish('p2', 'Poisson braisé', 'Capitaine du Chari'),
  ]),
  category('vide', 'Desserts', []),
  category('boissons', 'Boissons', [dish('p3', 'Jus de bissap', 'Fleurs d’hibiscus, frais')]),
];

describe('menu-view — le menu d’un restaurant (FEAT-041)', () => {
  it('SPEC-041-01-SC03 — une catégorie vide n’a ni onglet ni section', () => {
    expect(nonEmptyCategories(MENU).map((c) => c.id)).toEqual(['grill', 'boissons']);
    expect(filterMenu(MENU, '').categories.map((c) => c.id)).toEqual(['grill', 'boissons']);
    expect(categoryAnchor('grill')).toBe('categorie-grill');
  });

  it('SPEC-041-01-SC04 — « BRAISE » garde les deux braisés, accents et majuscules ignorés', () => {
    const view = filterMenu(MENU, 'BRAISE');
    expect(view.filtered).toBe(true);
    expect(view.categories.map((c) => c.id)).toEqual(['grill']);
    expect(view.categories[0]?.products.map((p) => p.name)).toEqual([
      'Poulet braisé',
      'Poisson braisé',
    ]);
    expect(view.count).toBe(2);
    expect(searchResultText(view.count)).toBe('2 plats');
    expect(searchResultText(1)).toBe('1 plat');
  });

  it('SPEC-041-01-SC04 — la description compte aussi', () => {
    const view = filterMenu(MENU, 'hibiscus');
    expect(view.categories.map((c) => c.id)).toEqual(['boissons']);
    expect(view.count).toBe(1);
  });

  it('SPEC-041-01-SC05 — rien ne correspond : « Aucun plat ne correspond »', () => {
    const view = filterMenu(MENU, 'pizza');
    expect(view.categories).toEqual([]);
    expect(view.count).toBe(0);
    expect(searchResultText(view.count)).toBe('Aucun plat ne correspond');
  });

  it('un texte vide (ou des espaces) rend tout le menu — ce que rend « Fermer la recherche »', () => {
    const view = filterMenu(MENU, '   ');
    expect(view.filtered).toBe(false);
    expect(view.count).toBe(3);
  });

  it('SPEC-041-01-SC04 — texte coupé à 80 caractères, espaces au bord ignorés', () => {
    expect(cleanMenuQuery('  braisé  ')).toBe('braisé');
    expect(cleanMenuQuery('x'.repeat(200))).toHaveLength(MENU_SEARCH_MAX);
  });

  it('SPEC-041-01-SC07 — en pause : « Fermé temporairement », on ne commande pas', () => {
    expect(closedNotice('PAUSED')).toEqual({
      title: 'Fermé temporairement',
      text: 'Vous pouvez voir le menu.',
    });
    expect(acceptsOrders('PAUSED')).toBe(false);
  });

  it('SPEC-041-01-SC08 — fermé : « Fermé pour le moment » ; ouvert : pas de bandeau', () => {
    expect(closedNotice('CLOSED')?.title).toBe('Fermé pour le moment');
    expect(closedNotice('UNAVAILABLE')?.title).toBe('Fermé pour le moment');
    expect(acceptsOrders('CLOSED')).toBe(false);
    expect(closedNotice('OPEN')).toBeNull();
    expect(acceptsOrders('OPEN')).toBe(true);
  });

  it('SPEC-041-01-SC01 — la section lue : la dernière dont le titre est passé sous la rangée', () => {
    const sections = [
      { id: 'plats', top: -600 },
      { id: 'grillades', top: 40 },
      { id: 'boissons', top: 520 },
    ];
    const screen = { line: 118, viewportHeight: 844, atBottom: false };
    expect(sectionBeingRead(sections, screen)).toBe('grillades');
    expect(sectionBeingRead(sections, { ...screen, line: 30 })).toBe('plats');
    // At the top of the page, before any title passed: the first.
    expect(sectionBeingRead([{ id: 'plats', top: 400 }], screen)).toBe('plats');
    expect(sectionBeingRead([], screen)).toBeNull();
  });

  it('SPEC-041-01-SC01 — en bas de la page, la dernière section à l’écran', () => {
    const sections = [
      { id: 'plats', top: -600 },
      { id: 'boissons', top: 480 },
    ];
    expect(sectionBeingRead(sections, { line: 118, viewportHeight: 844, atBottom: true })).toBe(
      'boissons',
    );
    expect(sectionBeingRead(sections, { line: 118, viewportHeight: 844, atBottom: false })).toBe(
      'plats',
    );
  });
});
