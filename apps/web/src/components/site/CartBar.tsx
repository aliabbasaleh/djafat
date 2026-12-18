'use client';

import { PageLink as Link } from '@djafat/ui';
import { usePathname } from 'next/navigation';
import { dishesText } from '@/lib/cart-summary';
import { formatMoney } from '@/lib/format';
import { useCartSummary } from './useCartSummary';
import styles from './CartBar.module.css';

/** A restaurant's page or one of its dishes' — not the list of restaurants. */
const WITH_BAR = /^\/restaurants\/[^/]+(\/products\/[^/]+)?\/?$/;

export function showsCartBar(pathname: string): boolean {
  return WITH_BAR.test(pathname);
}

/**
 * FEAT-027 (SPEC-027-04 R6): « Voir le panier » under 905 px, above the tabs, on a restaurant's
 * page and a dish's, when the cart has dishes — their number and the total shown; it opens
 * `/panier`. Placed after the footer by the layout, so the space it keeps below the page is the
 * very end of the document: the end of the page stays visible above it.
 */
export function CartBar() {
  const pathname = usePathname();
  return showsCartBar(pathname) ? <CartBarContent /> : null;
}

function CartBarContent() {
  const { count, totalMinor, currency } = useCartSummary();
  if (count < 1) return null;
  const total = formatMoney({ minor: totalMinor.toString(), currency });
  return (
    <>
      <div className={styles['spacer']} aria-hidden="true" />
      <Link
        href="/panier"
        className={styles['bar']}
        aria-label={`Voir le panier, ${dishesText(count)}, ${total}`}
      >
        <span className={styles['count']} aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
        <span className={styles['label']}>Voir le panier</span>
        <span className={styles['total']}>{total}</span>
      </Link>
    </>
  );
}
