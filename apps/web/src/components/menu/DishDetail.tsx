import type { ReactNode } from 'react';
import Image from 'next/image';
import type { ProductDetail, RestaurantDetail } from '@djafat/sdk';
import { Badge, Text, cx } from '@djafat/ui';
import { ProductOptionsForm } from '@/components/ProductOptionsForm';
import { Icon } from '@/components/ui-client';
import { formatMoney } from '@/lib/format';
import { CLOSED_REASON, acceptsOrders } from '@/lib/menu-view';
import styles from './DishDetail.module.css';

/**
 * FEAT-041 (SPEC-041-02 points 2, 3): a dish — its picture (a drawn icon without one, no emoji),
 * `heading`, description, price, availability and the options form — on the dish's own page and in
 * its panel over the menu. A closed or paused restaurant greys « Ajouter » (SPEC-041-01 point 5).
 */
export function DishDetail({
  product,
  restaurant,
  heading,
  imageSizes,
}: {
  readonly product: ProductDetail;
  readonly restaurant: Pick<RestaurantDetail, 'id' | 'slug' | 'name' | 'availability'>;
  /** The dish's name as a page title; the panel's title is its own. */
  readonly heading?: ReactNode;
  readonly imageSizes: string;
}) {
  return (
    <>
      <div className={cx(styles['imageWrap'])}>
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes={imageSizes}
            className={cx(styles['image'])}
            priority
          />
        ) : (
          <div className={styles['imageFallback']} aria-hidden="true">
            <Icon name="utensils" size={24} />
          </div>
        )}
      </div>

      <div className={styles['body']}>
        {heading}
        {product.description && <Text tone="secondary">{product.description}</Text>}
        <Text size="body" weight="bold" tone="brand" className={cx(styles['price'])}>
          {formatMoney(product.price)}
        </Text>

        {!product.isAvailable && (
          <div role="status" className={styles['unavailable']}>
            <Badge tone="warning">Indisponible pour le moment</Badge>
          </div>
        )}

        <ProductOptionsForm
          product={product}
          restaurant={{ id: restaurant.id, slug: restaurant.slug, name: restaurant.name }}
          closedReason={acceptsOrders(restaurant.availability) ? null : CLOSED_REASON}
        />
      </div>
    </>
  );
}
