import type { ApiClient, ListRestaurantsParams } from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import type { SearchCategory, SearchRestaurant } from './site-search';

/**
 * FEAT-027 (SPEC-027-02 R4, SPEC-027-05 R7): every restaurant and category of the public
 * catalogue, for the suggestions and for the restaurants' names — read once per page load.
 */

/** The API's largest page (`GET /restaurants`, `limit` ≤ 50). */
export const RESTAURANTS_PAGE_LIMIT = 50;
/** A guard: never more pages than this (2 500 restaurants). */
const MAX_PAGES = 50;

type CatalogClient = Pick<ApiClient, 'catalog'>;
export type RestaurantSummary = Awaited<
  ReturnType<ApiClient['catalog']['listRestaurants']>
>['items'][number];

/**
 * « Erreurs et cas limites »: more than 50 restaurants — the next pages are read up to `total`.
 * With `params`, every restaurant the API finds for them (SPEC-027-02 R5: a search, on one page).
 */
export async function fetchAllRestaurants(
  client: CatalogClient,
  params: Omit<ListRestaurantsParams, 'page' | 'limit'> = {},
): Promise<RestaurantSummary[]> {
  const all: RestaurantSummary[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await client.catalog.listRestaurants({
      ...params,
      page,
      limit: RESTAURANTS_PAGE_LIMIT,
    });
    all.push(...result.items);
    if (result.items.length === 0 || all.length >= result.total) break;
  }
  return all;
}

export interface CatalogIndex {
  readonly restaurants: readonly SearchRestaurant[];
  readonly categories: readonly SearchCategory[];
  readonly nameById: Readonly<Record<string, string>>;
  readonly slugById: Readonly<Record<string, string>>;
  /** FEAT-041 (SPEC-041-03 R1): each public restaurant's minimum order, for the cart's minimum bar. */
  readonly minOrderById: Readonly<Record<string, MoneyJson>>;
}

let pending: Promise<CatalogIndex> | null = null;

/** Read once per page load; a failed read is tried again next time. */
export function loadCatalogIndex(client: CatalogClient): Promise<CatalogIndex> {
  pending ??= (async () => {
    const [restaurants, categories] = await Promise.all([
      fetchAllRestaurants(client),
      client.catalog.listCategories(),
    ]);
    return {
      restaurants: restaurants.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        availability: r.availability,
      })),
      categories: categories.map((c) => ({ name: c.name, restaurantCount: c.restaurantCount })),
      nameById: Object.fromEntries(restaurants.map((r) => [r.id, r.name])),
      slugById: Object.fromEntries(restaurants.map((r) => [r.id, r.slug])),
      minOrderById: Object.fromEntries(restaurants.map((r) => [r.id, r.minOrder])),
    };
  })().catch((err: unknown) => {
    pending = null;
    throw err;
  });
  return pending;
}
