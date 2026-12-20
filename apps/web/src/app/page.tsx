import type { CategoryOption, PaginatedResponse, RestaurantListItem } from '@djafat/sdk';
import {
  Container,
  Stack,
  Heading,
  EmptyState,
  ErrorState,
  RestaurantCard,
  RestaurantCardGrid,
  RestaurantCardGridItem,
  cx,
  Text,
} from '@djafat/ui';
import { Button, Icon } from '@/components/ui-client';
import { api } from '@/lib/api';
import { SearchForm } from '@/components/SearchForm';
import { CategoryChipRow } from '@/components/CategoryChipRow';
import { HomeGreeting } from '@/components/HomeGreeting';
import { LastOrderCard } from '@/components/LastOrderCard';
import styles from './page.module.css';

/**
 * FEAT-043 (SPEC-043-01 point 1, R1, FEAT-043-Q21): why order here — only what the site does (cash
 * and mobile money, the pilot's two ways to pay; live tracking, FEAT-042).
 */
const TRUST_POINTS = [
  { icon: 'wallet', text: 'Payez à la livraison ou par mobile money' },
  { icon: 'motorbike', text: 'Des livreurs de votre quartier' },
  { icon: 'map-pinned', text: 'Suivez votre commande en direct' },
] as const;

export const dynamic = 'force-dynamic';

interface HomeData {
  readonly restaurants: PaginatedResponse<RestaurantListItem>;
  readonly categories: readonly CategoryOption[];
}

async function loadHomeData(): Promise<HomeData | null> {
  try {
    const [restaurants, categories] = await Promise.all([
      api.catalog.listRestaurants({ limit: 12, sort: 'recommended' }),
      api.catalog.listCategories(),
    ]);
    return { restaurants, categories };
  } catch {
    return null;
  }
}

/**
 * Home page (docs/20 §41, §60 mockup; docs/21 §9 — real value proposition +
 * strong visual hierarchy). Everything below the hero is PostgreSQL data
 * fetched through `@djafat/sdk`; nothing here is hardcoded.
 */
export default async function HomePage() {
  const data = await loadHomeData();
  const items = data?.restaurants.items ?? [];
  const openNow = items.filter((r) => r.availability === 'OPEN');
  const closedNow = items.filter((r) => r.availability !== 'OPEN');

  return (
    <Container as="main" className={cx(styles['main'])}>
      {/*
        No subtitle: it claimed "restaurants ouverts près de chez vous" — the
        catalogue is neither filtered to open ones nor to any proximity (there
        is no geo module yet), and it pushed the first orderable card below the
        fold on a phone. The heading alone carries the promise.
      */}
      <Stack as="section" gap="md" className={cx(styles['hero'])}>
        <HomeGreeting />
        <Heading level={1} size="display">
          Vos restaurants préférés, livrés à N&rsquo;Djamena
        </Heading>
        <SearchForm action="/restaurants" />
      </Stack>

      {/* SPEC-043-01 points 1, 2: three lines on a phone, three columns from 905 px. */}
      <ul className={cx(styles['points'])}>
        {TRUST_POINTS.map((point) => (
          <li key={point.icon} className={cx(styles['point'])}>
            <span className={cx(styles['pointIcon'])}>
              <Icon name={point.icon} size={20} />
            </span>
            <span>{point.text}</span>
          </li>
        ))}
      </ul>

      {/* SPEC-043-03: a signed-in customer's last delivered order, before « Catégories ». */}
      <LastOrderCard />

      {data && data.categories.length > 0 && (
        <Stack
          as="section"
          gap="sm"
          aria-labelledby="categories-heading"
          className={cx(styles['section'])}
        >
          <Heading level={2} id="categories-heading">
            Catégories
          </Heading>
          <CategoryChipRow categories={data.categories} />
        </Stack>
      )}

      {/*
        FEAT-031 (SPEC-031-02 R1): one grid, so four restaurants fill a laptop's
        row instead of two half rows. The open ones come first; a closed one
        keeps its badge (« Fermé », « Fermé temporairement ») — never sold as
        orderable — and, when nothing is open, a sentence says so above them.
      */}
      {!data && (
        <ErrorState
          title="Impossible de charger les restaurants"
          message="Vérifiez votre connexion et réessayez dans un instant."
        />
      )}
      {data && data.restaurants.items.length === 0 && (
        <EmptyState
          title="Aucun restaurant pour l'instant"
          message="Revenez bientôt — de nouveaux restaurants arrivent régulièrement."
        />
      )}

      {data && data.restaurants.items.length > 0 && (
        <>
          <Stack
            as="section"
            gap="sm"
            aria-labelledby="restaurants-heading"
            className={cx(styles['section'])}
          >
            <Heading level={2} id="restaurants-heading">
              Restaurants
            </Heading>
            {openNow.length === 0 && (
              <Text tone="secondary">
                Aucun restaurant n’est ouvert à cette heure : ils rouvriront plus tard dans la
                journée.
              </Text>
            )}
            <RestaurantCardGrid>
              {[...openNow, ...closedNow].map((r) => (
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
                  />
                </RestaurantCardGridItem>
              ))}
            </RestaurantCardGrid>
          </Stack>

          <p className={cx(styles['seeMore'])}>
            <Button href="/restaurants" variant="secondary">
              Voir tous les restaurants
            </Button>
          </p>
        </>
      )}

      {/*
        SPEC-043-01 point 3 (FEAT-043-Q21): the sign-ups, last — named like the section of
        « Mon profil »; the links open the existing forms.
      */}
      <section aria-labelledby="work-heading" className={cx(styles['band'])}>
        <Heading level={2} id="work-heading">
          Travailler avec DJAFAT
        </Heading>
        <div className={cx(styles['bandLinks'])}>
          <Button href="/compte?inscription=livreur" variant="secondary" size="lg">
            Devenir livreur
          </Button>
          <Button href="/compte?inscription=restaurant" variant="secondary" size="lg">
            Inscrire mon restaurant
          </Button>
        </div>
      </section>
    </Container>
  );
}
