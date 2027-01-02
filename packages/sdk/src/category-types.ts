import type { CategoryGroup, CategoryIconKey } from '@djafat/core';
import type { ApiHttp } from './http.js';

/**
 * FEAT-052 (SPEC-052-01): DJAFAT's list of categories, and what its pickers need — `@djafat/core`'s
 * own lists, never a copy, for the consoles that depend on the SDK only.
 */
export {
  CATEGORY_GROUPS,
  CATEGORY_ICON_CHOICES,
  nameMatches,
  type CategoryGroup,
  type CategoryIconKey,
} from '@djafat/core';

/** A category a dish can take. */
export interface CategoryType {
  readonly key: string;
  readonly label: string;
  /** A key of `CATEGORY_GROUPS`. */
  readonly group: string;
  /** A key of `CATEGORY_ICON_CHOICES`, drawn by `@djafat/ui/category-icon`. */
  readonly icon: string;
}

/** The admin console's view: the hidden ones too. */
export interface AdminCategoryType extends CategoryType {
  readonly active: boolean;
  /** The restaurants with dishes in it. */
  readonly restaurantCount: number;
}

export interface CategoryTypeInput {
  readonly label: string;
  readonly group: CategoryGroup;
  readonly icon: CategoryIconKey;
}

/** `GET /category-types`: what a restaurant chooses from, in the order of the picker. */
export async function readCategoryTypes(http: ApiHttp): Promise<readonly CategoryType[]> {
  const { categories } = await http.get<{ categories: readonly CategoryType[] }>('/category-types');
  return categories;
}

/** « Catégories » of the admin console: added, changed, hidden — never deleted. */
export function createCategoryTypesAdminClient(http: ApiHttp) {
  return {
    list: async (): Promise<readonly AdminCategoryType[]> =>
      (await http.get<{ categories: readonly AdminCategoryType[] }>('/admin/category-types'))
        .categories,
    /** 409 `CATEGORY_EXISTS` for a name already taken, accents and case aside. */
    create: (input: CategoryTypeInput) =>
      http.post<CategoryType>('/admin/category-types', { body: input }),
    update: (key: string, patch: Partial<CategoryTypeInput> & { readonly active?: boolean }) =>
      http.patch<CategoryType>(`/admin/category-types/${encodeURIComponent(key)}`, { body: patch }),
  };
}
