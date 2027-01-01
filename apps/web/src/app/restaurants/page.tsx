import type { Metadata, Route } from 'next';
import type { CategoryOption } from '@djafat/sdk';
import {
  Container,
  Stack,
  Heading,
  PageLink,
  Text,
  EmptyState,
  ErrorState,
  RestaurantCard,
  RestaurantCardGrid,
  RestaurantCardGridItem,
  cx,
} from '@djafat/ui';
import { CategoryIcon } from '@djafat/ui/category-icon';
import { Alert, Button } from '@/components/ui-client';
import { api } from '@/lib/api';
import { fetchAllRestaurants, type RestaurantSummary } from '@/lib/catalog-index';
import {
  hasFilters,
  isCategorySelected,
  listHref,
  parseKind,
  parseSort,
  type SortKey,
} from '@/lib/restaurant-filters';
import { mergeResults } from '@/lib/site-search';
import { Pagination } from '@/components/Pagination';
import { RestaurantFilters } from '@/components/RestaurantFilters';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Restaurants — DJAFAT',
  description: "Parcourez et recherchez les restaurants disponibles à N'Djamena sur DJAFAT.",
};

type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function parsePage(v: string | undefined): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

interface ResultsView {
  readonly items: readonly RestaurantSummary[];
  readonly total: number;
  readonly page: number;
  readonly totalPages: number;
}

/**
 * FEAT-027 (SPEC-027-02 R5): with a search, every restaurant the API finds, then those whose name
 * contains the text (accents and capitals aside) that it did not find — all on one page.
 */
async function searchResults(
  search: string,
  filters: { readonly openNow: boolean; readonly sort: SortKey | undefined },
): Promise<ResultsView> {
  const common = filters.openNow ? { openNow: true } : {};
  const [found, all] = await Promise.all([
    fetchAllRestaurants(api, {
      search,
      ...common,
      ...(filters.sort !== undefined ? { sort: filters.sort } : {}),
    }),
    // The names are a help: if they cannot be read, the API's results still show.
    fetchAllRestaurants(api, common).catch(() => []),
  ]);
  const items = mergeResults(found, all, search);
  return { items, total: items.length, page: 1, totalPages: 1 };
}

/** SPEC-043-04 « Erreurs »: the categories cannot be read — the row keeps its two chips, no message. */
async function loadCategories(): Promise<readonly CategoryOption[]> {
  try {
    return await api.catalog.listCategories();
  } catch {
    return [];
  }
}

/**
 * `/restaurants` — search + filter + paginated listing (docs/20 §26-§30,
 * §41). Filters live entirely in the URL query string. The bar's field is the
 * site's only search (SPEC-027-02 v3); FEAT-043 (SPEC-043-04): the filters are
 * a row of chips — links that change the address, and « Trier », which opens
 * the four sorts.
 */
export default async function RestaurantsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const sp = await searchParams;
  const search = firstValue(sp['search'])?.trim() || undefined;
  const openNow = firstValue(sp['openNow']) === 'true';
  const sort = parseSort(firstValue(sp['sort']));
  const page = parsePage(firstValue(sp['page']));

  // FEAT-052 (SPEC-052-01 R4): a category of DJAFAT's list; a typed search replaces it.
  const kind = search === undefined ? parseKind(firstValue(sp['kind'])) : undefined;

  const filters = { search, kind, openNow, sort };
  const categoriesRead = loadCategories();
  let result: ResultsView | null = null;
  try {
    result =
      search !== undefined
        ? await searchResults(search, { openNow, sort })
        : await api.catalog.listRestaurants({
            ...(kind !== undefined ? { kind } : {}),
            ...(openNow ? { openNow: true } : {}),
            ...(sort !== undefined ? { sort } : {}),
            page,
            limit: 20,
          });
  } catch {
    result = null;
  }
  const categories = await categoriesRead;

  const openCount = (result?.items ?? []).filter((r) => r.availability === 'OPEN').length;

  return (
    <Container as="main" className={cx(styles['main'])}>
      <Stack gap="md">
        <Heading level={1}>Restaurants</Heading>
        <RestaurantFilters
          filters={filters}
          categories={categories}
          icons={Object.fromEntries(
            categories.map((c) => [c.name, <CategoryIcon key={c.name} icon={c.icon} size={20} />]),
          )}
        />

        {/*
          SPEC-043-04 v4 point 1: what was searched, and the way out of it — on a phone the bar shows
          only its magnifier. A category needs none: its chip is chosen, and takes itself out.
        */}
        {search !== undefined && !categories.some((c) => isCategorySelected(filters, c)) && (
          <p className={cx(styles['searched'])}>
            <span>Résultats pour « {search} »</span>
            <PageLink
              href={listHref({ openNow, sort }) as Route}
              className={cx(styles['clearSearch'])}
            >
              Effacer la recherche
            </PageLink>
          </p>
        )}

        {!result && (
          <ErrorState
            title="Impossible de charger les restaurants"
            message="Vérifiez votre connexion et réessayez dans un instant."
          />
        )}
        {/* SPEC-043-04 « Erreurs »: a page past the last one says what it said on 0.49.0. */}
        {result && result.items.length === 0 && result.page > 1 && (
          <EmptyState
            title="Aucun résultat"
            message="Essayez une autre recherche, ou retirez le filtre « ouvert maintenant »."
          />
        )}
        {/* SPEC-043-04 point 8: nothing matches the filters — one button takes them all away. */}
        {result && result.items.length === 0 && result.page === 1 && hasFilters(filters) && (
          <EmptyState
            title="Aucun restaurant ne correspond"
            message="Essayez une autre recherche ou une autre catégorie."
            action={
              <Button href="/restaurants" variant="secondary">
                Retirer les filtres
              </Button>
            }
          />
        )}
        {result && result.items.length === 0 && result.page === 1 && !hasFilters(filters) && (
          <EmptyState
            title="Aucun restaurant pour l’instant"
            message="Revenez bientôt — de nouveaux restaurants arrivent régulièrement."
          />
        )}
        {result && result.items.length > 0 && openCount === 0 && !openNow && (
          <Alert tone="info">
            Aucun restaurant n&rsquo;est ouvert sur cette page pour le moment. Vous pouvez parcourir
            leurs menus, mais la commande ne sera possible qu&rsquo;à leur réouverture.
          </Alert>
        )}
        {result && result.items.length > 0 && (
          <div>
            {/*
              The raw total answers the wrong question: what a customer needs
              to know is how many they can order from RIGHT NOW. Counted on
              the current page only — `total` spans every page, and claiming a
              market-wide open count from one page's data would be a guess.
            */}
            <Text tone="secondary" size="small" className={cx(styles['count'])}>
              {result.total} restaurant{result.total > 1 ? 's' : ''}
              {openCount > 0
                ? ` · ${openCount} ouvert${openCount > 1 ? 's' : ''} sur cette page`
                : ' · aucun ouvert sur cette page'}
            </Text>
            <RestaurantCardGrid>
              {result.items.map((r) => (
                <RestaurantCardGridItem key={r.id}>
                  <RestaurantCard
                    href={`/restaurants/${r.slug}`}
                    name={r.name}
                    imageUrl={r.coverUrl}
                    status={r.availability}
                    ratingAvg={r.ratingAvg}
                    ratingCount={r.ratingCount}
                    etaMinutes={r.prepTimeMin}
                    description={r.description}
                    // SPEC-043-04 v2: straight under the page's « Restaurants » (level 1), no skipped level.
                    headingLevel={2}
                  />
                </RestaurantCardGridItem>
              ))}
            </RestaurantCardGrid>
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              basePath="/restaurants"
              searchParams={{
                search,
                kind,
                openNow: openNow ? 'true' : undefined,
                sort,
              }}
            />
          </div>
        )}
      </Stack>
    </Container>
  );
}
