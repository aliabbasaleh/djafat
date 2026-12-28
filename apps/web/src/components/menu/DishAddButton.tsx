'use client';

import { useState } from 'react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useToast } from '@djafat/ui';
import type { ProductSummary } from '@djafat/sdk';
import { Icon } from '@/components/ui-client';
import { LineStepper } from '@/components/cart/LineStepper';
import { CHANGE_FAILED } from '@/components/cart/useConfirmRemove';
import { useSiteCart } from '@/components/site/useSiteCart';
import type { GuestCartRestaurant } from '@/lib/guest-cart';
import { siteCart } from '@/lib/site-cart';
import { findLine, type SiteCartAdd, type SiteCartLine } from '@/lib/site-cart-store';
import styles from './Menu.module.css';

/**
 * FEAT-041 (SPEC-041-02 point 1): a dish's « + » on the menu, beside its card. Without options it
 * adds 1 without leaving the page and becomes « − N + » once the cart holds it; with options it
 * opens the dish (its panel over the menu); a closed restaurant greys it. An unavailable dish has
 * none (its card says so) — the menu does not render this button for it.
 */
export function DishAddButton({
  product,
  restaurant,
  href,
  disabledReason,
  busy,
  onAdd,
  onAskRemove,
}: {
  readonly product: ProductSummary;
  readonly restaurant: GuestCartRestaurant;
  /** The dish's address, which opens its panel. */
  readonly href: string;
  /** « Restaurant fermé »: greyed, with this reason. */
  readonly disabledReason: string | null;
  readonly busy: boolean;
  readonly onAdd: (input: SiteCartAdd) => void;
  readonly onAskRemove: (line: SiteCartLine) => void;
}) {
  const router = useRouter();
  const { show } = useToast();
  const cart = useSiteCart();
  const closed = disabledReason !== null;
  // R2: a « − » under way holds the counter, as an add does (review FEAT-041 #15).
  const [changing, setChanging] = useState(false);

  if (product.hasOptions) {
    return (
      <button
        type="button"
        className={styles['addButton']}
        aria-label={`Ajouter ${product.name}`}
        data-dish-add={product.id}
        title={disabledReason ?? undefined}
        disabled={closed}
        onClick={() => router.push(href as Route, { scroll: false })}
      >
        <Icon name="plus" size={20} />
      </button>
    );
  }

  const input: SiteCartAdd = {
    restaurant,
    productId: product.id,
    name: product.name,
    optionIds: [],
    optionNames: [],
    quantity: 1,
    unitPriceMinor: product.price.minor,
  };
  // FEAT-041-Q28: a dish without options has one line; its counter reads it.
  const line =
    cart.restaurant?.id === restaurant.id ? findLine(cart.lines, product.id, []) : undefined;

  if (!line) {
    return (
      <button
        type="button"
        className={styles['addButton']}
        aria-label={`Ajouter ${product.name}`}
        data-dish-add={product.id}
        title={disabledReason ?? undefined}
        disabled={closed || busy}
        onClick={() => onAdd(input)}
      >
        <Icon name="plus" size={20} />
      </button>
    );
  }

  async function minus(current: SiteCartLine) {
    if (current.quantity <= 1) {
      onAskRemove(current);
      return;
    }
    setChanging(true);
    try {
      if (!(await siteCart.setQuantity(current.key, current.quantity - 1)))
        show(CHANGE_FAILED, { tone: 'danger', key: 'cart' });
    } finally {
      setChanging(false);
    }
  }

  return (
    <LineStepper
      className={styles['counter']}
      name={product.name}
      quantity={line.quantity}
      busy={busy || changing}
      disabledReason={disabledReason}
      onMinus={() => void minus(line)}
      onPlus={() => onAdd(input)}
    />
  );
}
