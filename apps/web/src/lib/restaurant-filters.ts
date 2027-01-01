import type { CategoryOption, ListRestaurantsParams } from '@djafat/sdk';

/**
 * FEAT-043 (SPEC-043-04): the restaurant list's filters live in its address — `openNow=true`, a
 * `sort`, a `search`, and a category: `kind`, its key in DJAFAT's list (FEAT-052, SPEC-052-01 R4), or
 * a search of its name for one a restaurant named itself (R2). Every chip is a link built here; a link to a changed filter goes back to page 1 (point 7, FEAT-043-Q20).
 */

export type SortKey = NonNullable<ListRestaurantsParams['sort']>;

export interface ListFilters {
  readonly search?: string | undefined;
  /** FEAT-052: a category of DJAFAT's list (`CategoryOption.kind`). */
  readonly kind?: string | undefined;
  readonly openNow: boolean;
  readonly sort?: SortKey | undefined;
}

const LIST_PATH = '/restaurants';

/** R1: the server's sorts, in this order (FEAT-043-Q17: « Nom (A → Z) »). */
export const SORT_CHOICES: ReadonlyArray<{ readonly value: SortKey; readonly label: string }> = [
  { value: 'recommended', label: 'Recommandés' },
  { value: 'rating', label: 'Mieux notés' },
  { value: 'delivery_time', label: 'Plus rapides' },
  { value: 'name', label: 'Nom (A → Z)' },
];

/** R1: a sort the server knows; anything else is the default (« Recommandés »). */
export function parseSort(value: string | undefined): SortKey | undefined {
  return SORT_CHOICES.find((choice) => choice.value === value)?.value;
}

/** Point 4: what « Trier » says — « Recommandés » by default. */
export function sortLabel(sort: SortKey | undefined): string {
  return SORT_CHOICES.find((choice) => choice.value === (sort ?? 'recommended'))?.label ?? '';
}

/** A key the server can read; anything else in the address is no filter (never an error page). */
export function parseKind(value: string | undefined): string | undefined {
  return value !== undefined && /^[a-z0-9_]{1,48}$/.test(value) ? value : undefined;
}

/** `/restaurants` with these filters, in a stable order (`kind`, `openNow`, `search`, `sort`), page 1. */
export function listHref(filters: ListFilters): string {
  const params = new URLSearchParams();
  if (filters.kind) params.set('kind', filters.kind);
  if (filters.openNow) params.set('openNow', 'true');
  if (filters.search) params.set('search', filters.search);
  if (filters.sort && filters.sort !== 'recommended') params.set('sort', filters.sort);
  const query = params.toString();
  return query ? `${LIST_PATH}?${query}` : LIST_PATH;
}

/** Point 3: « Ouvert maintenant » puts `openNow=true` in the address, or takes it out. */
export function openNowHref(filters: ListFilters): string {
  return listHref({ ...filters, openNow: !filters.openNow });
}

/** Point 4: a sort in the address; « Recommandés » takes it out. */
export function sortHref(filters: ListFilters, sort: SortKey): string {
  return listHref({ ...filters, sort });
}

export type FilterCategory = Pick<CategoryOption, 'name' | 'kind'>;

/**
 * Point 5: chosen when the filter is its key, or the search exactly its name (FEAT-043-Q20, and the
 * links shared before FEAT-052).
 */
export function isCategorySelected(filters: ListFilters, category: FilterCategory): boolean {
  return (
    (Boolean(category.kind) && filters.kind === category.kind) || filters.search === category.name
  );
}

/** Point 5: a category replaces the typed text and the category before it; chosen, it goes. */
export function categoryHref(filters: ListFilters, category: FilterCategory): string {
  const others = { ...filters, search: undefined, kind: undefined };
  if (isCategorySelected(filters, category)) return listHref(others);
  return listHref(
    category.kind ? { ...others, kind: category.kind } : { ...others, search: category.name },
  );
}

/** Point 8: a search, a category, « Ouvert maintenant », or a sort other than « Recommandés ». */
export function hasFilters(filters: ListFilters): boolean {
  return (
    Boolean(filters.search) ||
    Boolean(filters.kind) ||
    filters.openNow ||
    (filters.sort !== undefined && filters.sort !== 'recommended')
  );
}
