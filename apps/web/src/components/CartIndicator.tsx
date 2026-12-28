'use client';

import { useCallback, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PageLink as Link, Popover, WIDE_QUERY, cx, useMediaQuery } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { CartPanel } from '@/components/cart/CartPanel';
import { cartLabel } from '@/lib/cart-summary';
import { useCartSummary } from './site/useCartSummary';
import styles from './site/SiteHeader.module.css';

/**
 * The bar's cart (docs/22 §17.4; FEAT-027, SPEC-027-01 R5): the number of dishes — the browser's
 * cart for a visitor, the account's for a signed-in customer. Its name says the number (« Panier,
 * 2 plats »); the badge repeats it for the eye only.
 *
 * FEAT-041 (SPEC-041-03 point 5, SPEC-041-03-SC10): from 905 px a click opens the mini-cart under
 * it (Escape, a click beside or the button again close it, and the focus comes back to the
 * button); below 905 px, and on `/panier` itself, it stays a link to `/panier`.
 */
export function CartIndicator() {
  const { count } = useCartSummary();
  const wide = useMediaQuery(WIDE_QUERY);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const icon = (
    <>
      <Icon name="shopping-bag" size={24} />
      {count > 0 && (
        <span className={styles['badge']} aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </>
  );

  if (!wide || pathname === '/panier') {
    return (
      <Link href="/panier" className={styles['iconButton']} aria-label={cartLabel(count)}>
        {icon}
      </Link>
    );
  }

  return (
    <Popover
      open={open}
      onClose={close}
      align="end"
      label="Votre panier"
      className={cx(styles['panel'], styles['panelEnd'], styles['cartPanel'])}
      trigger={
        <button
          type="button"
          className={styles['iconButton']}
          aria-label={cartLabel(count)}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {icon}
        </button>
      }
    >
      <h2 className={styles['panelTitle']}>Votre panier</h2>
      <div className={styles['cartPanelBody']}>
        <CartPanel variant="mini" onNavigate={close} />
      </div>
    </Popover>
  );
}
