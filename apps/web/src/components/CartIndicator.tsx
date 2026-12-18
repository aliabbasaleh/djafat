'use client';

import { PageLink as Link } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { cartLabel } from '@/lib/cart-summary';
import { useCartSummary } from './site/useCartSummary';
import styles from './site/SiteHeader.module.css';

/**
 * The bar's cart (docs/22 §17.4; FEAT-027, SPEC-027-01 R5): a link to `/panier` with the number of
 * dishes — the browser's cart for a visitor, the account's for a signed-in customer. Read again
 * whenever the session changes or a page dispatches `djafat:cart-changed`; no polling, no global
 * store: the bar is just another cart reader. Its name says the number (« Panier, 2 plats »); the
 * badge repeats it for the eye only.
 */
export function CartIndicator() {
  const { count } = useCartSummary();
  return (
    <Link href="/panier" className={styles['iconButton']} aria-label={cartLabel(count)}>
      <Icon name="shopping-bag" size={24} />
      {count > 0 && (
        <span className={styles['badge']} aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
