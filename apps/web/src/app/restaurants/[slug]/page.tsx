import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ApiClientError } from '@djafat/sdk';
import {
  Container,
  Heading,
  Text,
  RestaurantStatusBadge,
  EmptyState,
  VisuallyHidden,
  cx,
} from '@djafat/ui';
import { RestaurantMenu } from '@/components/menu/RestaurantMenu';
import { CategoryIcon } from '@djafat/ui/category-icon';
import { Icon } from '@/components/ui-client';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import styles from './page.module.css';

export const dynamic = 'force-dynamic';

interface RouteParams {
  readonly slug: string;
}

/** SEO metadata (docs/20 §59): title/description/canonical/Open Graph, from real restaurant data. */
export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const restaurant = await api.catalog.getRestaurant(slug);
    const title = `${restaurant.name} — DJAFAT`;
    const description = restaurant.description ?? `Commandez chez ${restaurant.name} sur DJAFAT.`;
    return {
      title,
      description,
      alternates: { canonical: `/restaurants/${restaurant.slug}` },
      openGraph: {
        title,
        description,
        type: 'website',
        ...(restaurant.coverUrl ? { images: [{ url: restaurant.coverUrl }] } : {}),
      },
    };
  } catch {
    return { title: 'Restaurant — DJAFAT' };
  }
}

/**
 * `/restaurants/[slug]` — restaurant detail + menu (docs/20 §32-§33, §41,
 * §60; docs/21 §9). A restaurant that is not publicly visible
 * (draft/suspended/unknown slug) 404s exactly like an unknown one — no
 * distinguishing signal is leaked to the client (docs/20 §3, §52 IDOR).
 *
 * FEAT-041 (SPEC-041-01): drawn icons instead of emoji, the cover in 16:9 on a phone and a low
 * banner on a computer, then `RestaurantMenu` — the category row with its search, the « + » of each
 * dish, the « fermé » banner and, from 1240 px, the cart column.
 */
export default async function RestaurantDetailPage({ params }: { params: Promise<RouteParams> }) {
  const { slug } = await params;

  let restaurant: Awaited<ReturnType<typeof api.catalog.getRestaurant>>;
  let menu: Awaited<ReturnType<typeof api.catalog.getMenu>>;
  try {
    [restaurant, menu] = await Promise.all([
      api.catalog.getRestaurant(slug),
      api.catalog.getMenu(slug),
    ]);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 404) notFound();
    throw err;
  }

  const hasProducts = menu.some((category) => category.products.length > 0);

  return (
    <Container as="main" className={cx(styles['main'])}>
      {/* FEAT-041 (SPEC-041-01 point 1): 16:9 on a phone, a low banner from 905 px. */}
      <div className={cx(styles['cover'])}>
        {restaurant.coverUrl ? (
          <Image
            src={restaurant.coverUrl}
            alt=""
            fill
            sizes="(max-width: 1180px) 100vw, 1180px"
            className={cx(styles['coverImage'])}
            priority
          />
        ) : (
          <div className={cx(styles['coverFallback'])} aria-hidden="true">
            <Icon name="utensils" size={24} />
          </div>
        )}
      </div>

      <div className={cx(styles['headerCard'])}>
        {restaurant.logoUrl && (
          <Image
            src={restaurant.logoUrl}
            alt={`Logo ${restaurant.name}`}
            width={72}
            height={72}
            className={cx(styles['logo'])}
          />
        )}
        <div className={cx(styles['headerText'])}>
          <div className={cx(styles['nameRow'])}>
            <Heading level={1}>{restaurant.name}</Heading>
            <RestaurantStatusBadge status={restaurant.availability} />
          </div>
          {restaurant.description && (
            <Text tone="secondary" className={cx(styles['description'])}>
              {restaurant.description}
            </Text>
          )}
          <Text size="small" tone="secondary" className={cx(styles['meta'])}>
            <span className={cx(styles['metaItem'])}>
              <Icon name="star" size={16} />
              {/* The star is a drawing (SPEC-041-04-SC01): a screen reader hears « Note 4.6 ». */}
              <VisuallyHidden>Note </VisuallyHidden>
              {restaurant.ratingAvg.toFixed(1)}
              {restaurant.ratingCount > 0 && ` (${restaurant.ratingCount} avis)`}
            </span>
            <span className={cx(styles['metaItem'])}>
              <Icon name="clock" size={16} />
              {restaurant.prepTimeMin} min de préparation
            </span>
            {restaurant.minOrder.minor !== '0' && (
              <span className={cx(styles['metaItem'])}>
                Commande min. {formatMoney(restaurant.minOrder)}
              </span>
            )}
          </Text>
          {restaurant.addressText && (
            <Text size="small" tone="secondary" className={cx(styles['address'])}>
              <span className={cx(styles['metaItem'])}>
                <Icon name="map-pin" size={16} />
                {restaurant.addressText}
              </span>
            </Text>
          )}
        </div>
      </div>

      {hasProducts ? (
        <RestaurantMenu
          restaurant={{
            id: restaurant.id,
            slug: restaurant.slug,
            name: restaurant.name,
            availability: restaurant.availability,
            minOrder: restaurant.minOrder,
          }}
          menu={menu}
          icons={Object.fromEntries(
            menu.map((c) => [c.id, <CategoryIcon key={c.id} icon={c.icon} size={20} />]),
          )}
        />
      ) : (
        <EmptyState
          title="Menu indisponible pour l'instant"
          message="Ce restaurant n'a pas encore publié son menu."
        />
      )}
    </Container>
  );
}
