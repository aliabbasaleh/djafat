'use client';

import { useState } from 'react';
import { Icon } from '@/components/ui-client';
import { cx } from '@djafat/ui';
import styles from './Cart.module.css';

/** The kit's add-to-cart limit (`guest-cart.ts`, `MAX_GUEST_QUANTITY`). */
export const MAX_LINE_QUANTITY = 99;

/**
 * FEAT-041 (SPEC-041-02 point 1, SPEC-041-03 point 1): « − N + » of a dish — on the menu, in the
 * cart column and the mini-cart. 44 px targets; the number is read by `aria-live`, by the stepper in
 * use only — on a computer the menu's counter and the column show the same line, said once (review
 * FEAT-041 #10). At 99, « 99 au plus » is said too, not only shown on hover (review #9).
 */
export function LineStepper({
  name,
  quantity,
  onMinus,
  onPlus,
  busy = false,
  disabledReason = null,
  className,
}: {
  readonly name: string;
  readonly quantity: number;
  readonly onMinus: () => void;
  readonly onPlus: () => void;
  readonly busy?: boolean;
  /** « Restaurant fermé »: both buttons greyed, with this reason. */
  readonly disabledReason?: string | null;
  readonly className?: string | undefined;
}) {
  const closed = disabledReason !== null;
  const full = quantity >= MAX_LINE_QUANTITY;
  // In use since the focus came in; no longer once it goes to something else. A button greyed while
  // focused (« + » at 99) may lose the focus to nothing: the stepper is still the one in use.
  const [inUse, setInUse] = useState(false);
  return (
    <div
      className={cx(styles['stepper'], className)}
      role="group"
      aria-label={name}
      onFocus={() => setInUse(true)}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) setInUse(false);
      }}
    >
      <button
        type="button"
        className={styles['stepperButton']}
        aria-label={`Retirer un ${name}`}
        title={disabledReason ?? undefined}
        disabled={busy || closed}
        onClick={onMinus}
      >
        <Icon name="minus" size={20} />
      </button>
      <span className={styles['stepperValue']} aria-live={inUse ? 'polite' : 'off'}>
        <span aria-hidden="true">{quantity}</span>
        <span className={styles['visuallyHidden']}>
          {`${name}, ${quantity} dans le panier${full ? ', 99 au plus' : ''}`}
        </span>
      </span>
      <button
        type="button"
        className={styles['stepperButton']}
        aria-label={`Ajouter un ${name}`}
        title={disabledReason ?? (full ? '99 au plus' : undefined)}
        disabled={busy || closed || full}
        onClick={onPlus}
      >
        <Icon name="plus" size={20} />
      </button>
    </div>
  );
}
