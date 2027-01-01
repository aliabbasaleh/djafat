import {
  CATEGORY_GROUPS,
  CATEGORY_ICON_CHOICES,
  nameMatches,
  type AdminCategoryType,
  type CategoryGroup,
  type CategoryIconKey,
  type CategoryTypeInput,
} from '@djafat/sdk';

/** FEAT-052 (SPEC-052-01 R6): « Catégories » — its form and its list. Pure. */
export interface CategoryForm {
  readonly label: string;
  readonly group: CategoryGroup;
  readonly icon: CategoryIconKey | null;
}

/** An empty form, or the category's own values. */
export function categoryForm(category: AdminCategoryType | null): CategoryForm {
  const group = CATEGORY_GROUPS.find((g) => g.key === category?.group) ?? CATEGORY_GROUPS[0];
  return {
    label: category?.label ?? '',
    group: group.key,
    icon: CATEGORY_ICON_CHOICES.find((choice) => choice.key === category?.icon)?.key ?? null,
  };
}

export interface CategoryProblems {
  readonly label: string | null;
  readonly icon: string | null;
}

/** The API's own limits (`category-type.schema.ts`), said before sending. */
export function categoryProblems(form: CategoryForm): CategoryProblems {
  const length = form.label.trim().length;
  return {
    label:
      length < 2
        ? 'Écrivez le nom, au moins 2 caractères.'
        : length > 40
          ? 'Au plus 40 caractères.'
          : null,
    icon: form.icon === null ? 'Choisissez une icône.' : null,
  };
}

/** What is sent, or null while something is missing. */
export function categoryInput(form: CategoryForm): CategoryTypeInput | null {
  const { label, icon } = categoryProblems(form);
  if (label || icon || form.icon === null) return null;
  return { label: form.label.trim(), group: form.group, icon: form.icon };
}

export interface CategoryGroupRows {
  readonly key: string;
  readonly label: string;
  readonly categories: readonly AdminCategoryType[];
}

/** The list by group, for a typed text; a group without an answer is left out. */
export function categoryRows(
  categories: readonly AdminCategoryType[],
  typed: string,
): readonly CategoryGroupRows[] {
  return CATEGORY_GROUPS.map((group) => ({
    ...group,
    categories: categories.filter((c) => c.group === group.key && nameMatches(typed, c.label)),
  })).filter((group) => group.categories.length > 0);
}

/** « 3 restaurants », « 1 restaurant », « aucun restaurant ». */
export function usedByText(count: number): string {
  if (count === 0) return 'aucun restaurant';
  return count === 1 ? '1 restaurant' : `${count} restaurants`;
}
