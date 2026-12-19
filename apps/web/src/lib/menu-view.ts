import type {
  MenuCategoryWithProducts,
  ProductSummary,
  RestaurantAvailabilityStatus,
} from '@djafat/sdk';
import { dishesText } from './cart-summary';

/**
 * FEAT-041 (SPEC-041-01): what a restaurant's menu shows — the categories that have dishes, the
 * menu search (in the menu already loaded, FEAT-041-Q13) and the words of the « fermé » banner.
 */

/** R3: the search text is cut at 80 characters. */
export const MENU_SEARCH_MAX = 80;

/** The anchor of a category's section; its tab links to it and works without script. */
export function categoryAnchor(categoryId: string): string {
  return `categorie-${categoryId}`;
}

/** R2: only a category with at least one dish has a tab and a section. */
export function nonEmptyCategories(
  menu: readonly MenuCategoryWithProducts[],
): MenuCategoryWithProducts[] {
  return menu.filter((category) => category.products.length > 0);
}

/** Accents and capitals ignored: « BRAISÉ », « braise » and « Braisé » are the same word. */
export function searchable(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** R3: spaces at the edges ignored, 80 characters at most. */
export function cleanMenuQuery(raw: string): string {
  return raw.trim().slice(0, MENU_SEARCH_MAX).trim();
}

function matches(product: ProductSummary, needle: string): boolean {
  return (
    searchable(product.name).includes(needle) ||
    (product.description !== null && searchable(product.description).includes(needle))
  );
}

export interface MenuView {
  readonly categories: readonly MenuCategoryWithProducts[];
  /** The number of dishes shown. */
  readonly count: number;
  /** Whether a search text filters the menu. */
  readonly filtered: boolean;
}

/**
 * R2, R3: the categories and dishes shown for a search text — the dishes whose name or description
 * contains it; an empty text shows the whole menu.
 */
export function filterMenu(menu: readonly MenuCategoryWithProducts[], query: string): MenuView {
  const needle = searchable(cleanMenuQuery(query));
  const categories =
    needle.length === 0
      ? nonEmptyCategories(menu)
      : nonEmptyCategories(
          menu.map((category) => ({
            ...category,
            products: category.products.filter((product) => matches(product, needle)),
          })),
        );
  const count = categories.reduce((sum, category) => sum + category.products.length, 0);
  return { categories, count, filtered: needle.length > 0 };
}

/** R4: what the live region says — « 2 plats », or « Aucun plat ne correspond ». */
export function searchResultText(count: number): string {
  return count === 0 ? 'Aucun plat ne correspond' : dishesText(count);
}

/** Where a section is on screen: its id and the top of its title, in px from the window's top. */
export interface SectionPosition {
  readonly id: string;
  readonly top: number;
}

/**
 * SPEC-041-01-SC01: the section being read — the last one whose title has passed under the
 * category row (`line`); at the very bottom of the page, where the last sections can no longer
 * reach the row, the last one on screen. `null` without sections.
 */
export function sectionBeingRead(
  sections: readonly SectionPosition[],
  { line, viewportHeight, atBottom }: { line: number; viewportHeight: number; atBottom: boolean },
): string | null {
  if (sections.length === 0) return null;
  if (atBottom) {
    const onScreen = sections.filter((section) => section.top < viewportHeight);
    if (onScreen.length > 0) return onScreen[onScreen.length - 1]!.id;
  }
  const passed = sections.filter((section) => section.top <= line);
  return (passed.length > 0 ? passed[passed.length - 1]! : sections[0]!).id;
}

/** R1: the server says whether the restaurant takes orders. */
export function acceptsOrders(availability: RestaurantAvailabilityStatus): boolean {
  return availability === 'OPEN';
}

export interface ClosedNotice {
  readonly title: string;
  readonly text: string;
}

/** Point 5: the banner of a closed or paused restaurant; none when it is open. */
export function closedNotice(availability: RestaurantAvailabilityStatus): ClosedNotice | null {
  if (availability === 'OPEN') return null;
  return {
    title: availability === 'PAUSED' ? 'Fermé temporairement' : 'Fermé pour le moment',
    text: 'Vous pouvez voir le menu.',
  };
}

/** The reason given on a greyed « + » (SPEC-041-02). */
export const CLOSED_REASON = 'Restaurant fermé';
