'use client';

import { useMediaQuery } from '@djafat/ui';
import { CartPanel } from './CartPanel';
import styles from './Cart.module.css';

/** SPEC-041-03 point 4: from 1240 px, beside the menu. */
export const CART_COLUMN_QUERY = '(min-width: 1240px)';

/**
 * FEAT-041 (SPEC-041-03 point 4, SPEC-041-03-SC11, SC12): « Votre panier », a column at the right
 * of a restaurant's menu from 1240 px, kept under the site's bar while the menu scrolls. Not
 * rendered below (the « Voir le panier » bar and the mini-cart are there).
 */
export function CartColumn({ restaurantId }: { readonly restaurantId: string }) {
  const wide = useMediaQuery(CART_COLUMN_QUERY);
  if (!wide) return null;
  return (
    <aside className={styles['column']} aria-labelledby="votre-panier">
      <h2 id="votre-panier" className={styles['columnTitle']}>
        Votre panier
      </h2>
      <CartPanel variant="column" pageRestaurantId={restaurantId} />
    </aside>
  );
}
