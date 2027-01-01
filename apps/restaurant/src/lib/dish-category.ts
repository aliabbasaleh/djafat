import {
  CATEGORY_GROUPS,
  nameMatches,
  type CategoryType,
  type ManagementCategory,
} from '@djafat/sdk';

/**
 * FEAT-052 (SPEC-052-01 R3): the category of a dish is picked from DJAFAT's list, never created by the
 * restaurant. Its section in the menu is made by the API with the first dish. Pure.
 */
export interface DishCategory {
  /** The restaurant's section when it has one, else `type:<key>` of the list. */
  readonly value: string;
  readonly label: string;
  readonly icon: string | null;
  /** A key of `CATEGORY_GROUPS`, or `mine`. */
  readonly group: string;
}

const FROM_LIST = 'type:';
const MINE = { key: 'mine', label: 'Déjà dans votre menu' };

/** The list, then what the restaurant has outside it: its older sections, a category hidden since. */
export function dishCategories(
  types: readonly CategoryType[],
  sections: readonly ManagementCategory[],
): readonly DishCategory[] {
  const offered = new Set(types.map((type) => type.key));
  return [
    ...types.map((type) => ({
      value: sections.find((s) => s.kind === type.key)?.id ?? `${FROM_LIST}${type.key}`,
      label: type.label,
      icon: type.icon,
      group: type.group,
    })),
    ...sections
      .filter((s) => s.products.length > 0 && (s.kind === null || !offered.has(s.kind)))
      .map((s) => ({ value: s.id, label: s.name, icon: s.icon, group: MINE.key })),
  ];
}

/** What the API receives for the value chosen. */
export function placeOf(
  value: string,
): { readonly kind: string } | { readonly categoryId: string } {
  return value.startsWith(FROM_LIST)
    ? { kind: value.slice(FROM_LIST.length) }
    : { categoryId: value };
}

export interface DishCategoryGroup {
  readonly key: string;
  readonly label: string;
  readonly categories: readonly DishCategory[];
}

/** The dropdown's content for a typed text, by group; a group without an answer is left out. */
export function foundCategories(
  categories: readonly DishCategory[],
  typed: string,
): readonly DishCategoryGroup[] {
  return [...CATEGORY_GROUPS, MINE]
    .map((group) => ({
      key: group.key,
      label: group.label,
      categories: categories.filter((c) => c.group === group.key && nameMatches(typed, c.label)),
    }))
    .filter((group) => group.categories.length > 0);
}
