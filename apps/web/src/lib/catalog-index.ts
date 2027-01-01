import type { ApiClient, ListRestaurantsParams, RestaurantAvailabilityStatus } from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import type { SearchCategory, SearchRestaurant } from './site-search';

/**
 * FEAT-027 (SPEC-027-02 R4, SPEC-027-05 R7): every restaurant and category of the public
 * catalogue, for the suggestions and for the restaurants' names — read once, then kept for the
 * visit's pages (moving between pages keeps this module) for `CATALOG_INDEX_MAX_AGE_MS`.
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
  /**
   * FEAT-043 (SPEC-043-02 points 4 to 6): each public restaurant's state now — « Recommander »,
   * « Fermé pour le moment », or nothing for a restaurant no longer listed.
   */
  readonly availabilityById: Readonly<Record<string, RestaurantAvailabilityStatus>>;
}

/**
 * FEAT-043-Q28: the list now says whether each restaurant is open (« Recommander » or « Fermé pour
 * le moment », SPEC-043-02 points 4 to 6), which changes during a visit: it is read again after this.
 */
export const CATALOG_INDEX_MAX_AGE_MS = 5 * 60_000;

let pending: Promise<CatalogIndex> | null = null;
let readAt = 0;

/**
 * Read once, kept `CATALOG_INDEX_MAX_AGE_MS` — or `maxAgeMs`, for a page where a restaurant that
 * opens or closes matters sooner (the cart, FEAT-051); a failed read is tried again next time.
 */
export function loadCatalogIndex(
  client: CatalogClient,
  maxAgeMs: number = CATALOG_INDEX_MAX_AGE_MS,
): Promise<CatalogIndex> {
  if (pending && Date.now() - readAt > maxAgeMs) pending = null;
  if (!pending) readAt = Date.now();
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
      categories: categories.map((c) => ({
        name: c.name,
        kind: c.kind,
        restaurantCount: c.restaurantCount,
      })),
      nameById: Object.fromEntries(restaurants.map((r) => [r.id, r.name])),
      slugById: Object.fromEntries(restaurants.map((r) => [r.id, r.slug])),
      minOrderById: Object.fromEntries(restaurants.map((r) => [r.id, r.minOrder])),
      availabilityById: Object.fromEntries(restaurants.map((r) => [r.id, r.availability])),
    };
  })().catch((err: unknown) => {
    pending = null;
    throw err;
  });
  return pending;
}
