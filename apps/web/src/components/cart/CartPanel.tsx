'use client';

import { useEffect, useRef } from 'react';
import type { Route } from 'next';
import { PageLink as Link, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { useSiteCart } from '@/components/site/useSiteCart';
import { formatMoney } from '@/lib/format';
import { minimumState, minimumTexts } from '@/lib/minimum';
import { siteCart } from '@/lib/site-cart';
import { CartLines } from './CartLines';
import { MinimumBar } from './MinimumBar';
import { useConfirmRemove } from './useConfirmRemove';
import styles from './Cart.module.css';

/**
 * FEAT-041 (SPEC-041-03 points 2, 4, 5): the page's cart in short — its restaurant, its lines, the
 * subtotal, the minimum and « Commander » — for the cart column of a restaurant's page and the
 * bar's mini-cart. `pageRestaurantId`: on a restaurant's page, a cart from another restaurant is
 * named (« Votre panier est chez Le Sahel Grill »).
 */
export function CartPanel({
  variant,
  pageRestaurantId,
  onNavigate,
}: {
  readonly variant: 'column' | 'mini';
  readonly pageRestaurantId?: string;
  /** The mini-cart closes when one of its links is followed. */
  readonly onNavigate?: () => void;
}) {
  const cart = useSiteCart();
  const rootRef = useRef<HTMLDivElement>(null);
  // SPEC-041-03 UI: a removed line's « − » is gone — the focus stays in the cart (the mini-cart keeps it).
  const confirm = useConfirmRemove({ returnFocus: () => rootRef.current });
  const hasLines = cart.lines.length > 0;
  // `exactOptionalPropertyTypes`: a link's `onClick` only when there is one.
  const follow = onNavigate ? { onClick: onNavigate } : {};

  useEffect(() => {
    if (hasLines) siteCart.requireRestaurantFacts();
  }, [hasLines]);

  if (!hasLines) {
    return (
      <div ref={rootRef} tabIndex={-1} className={styles['panelRoot']}>
        {variant === 'column' ? (
          <p className={styles['empty']}>
            Votre panier est vide. Touchez « + » pour ajouter un plat.
          </p>
        ) : (
          <div className={styles['empty']}>
            <p>Votre panier est vide.</p>
            <Link href="/restaurants" className={cx(styles['textLink'])} {...follow}>
              Voir les restaurants
            </Link>
          </div>
        )}
        {confirm.dialog}
      </div>
    );
  }

  const restaurant = cart.restaurant;
  const elsewhere =
    pageRestaurantId !== undefined && restaurant !== null && restaurant.id !== pageRestaurantId;
  const minimum = minimumState(
    cart.subtotalMinor,
    restaurant?.minOrder ? BigInt(restaurant.minOrder.minor) : null,
  );
  const subtotal = formatMoney({ minor: cart.subtotalMinor.toString(), currency: cart.currency });

  return (
    <div ref={rootRef} tabIndex={-1} className={cx(styles['panel'], styles['panelRoot'])}>
      {restaurant?.name &&
        (elsewhere ? (
          <p className={styles['elsewhere']}>Votre panier est chez {restaurant.name}</p>
        ) : (
          <p className={styles['restaurantName']}>
            {restaurant.slug ? (
              <Link
                href={`/restaurants/${restaurant.slug}` as Route}
                className={cx(styles['textLink'])}
                {...follow}
              >
                {restaurant.name}
              </Link>
            ) : (
              restaurant.name
            )}
          </p>
        ))}
      <CartLines lines={cart.lines} currency={cart.currency} onAskRemove={confirm.ask} />
      <div className={styles['subtotal']}>
        <span>Sous-total</span>
        <span>{subtotal}</span>
      </div>
      {minimum && <MinimumBar state={minimum} currency={cart.currency} />}
      <div className={styles['panelActions']}>
        {minimum ? (
          <Button fullWidth disabled>
            {minimumTexts(minimum, cart.currency).missing}
          </Button>
        ) : (
          <Button fullWidth href="/panier" {...follow}>
            Commander
          </Button>
        )}
        {variant === 'mini' && (
          <Button fullWidth variant="secondary" href="/panier" {...follow}>
            Voir le panier
          </Button>
        )}
      </div>
      {confirm.dialog}
    </div>
  );
}
