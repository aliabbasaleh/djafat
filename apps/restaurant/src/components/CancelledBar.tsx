'use client';

import { Icon, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { cancelledWords, type OrderNews } from '@/lib/order-news';
import styles from './CancelledBar.module.css';

/**
 * FEAT-051 (SPEC-051-04 R2, audit FE-21): « Commande … annulée » at the top of every page, in view,
 * until « Vu » — the order has already left the board, the kitchen may still be cooking it.
 */
export function CancelledBar({
  items,
  onSeen,
}: {
  readonly items: readonly OrderNews[];
  readonly onSeen: () => void;
}) {
  const words = cancelledWords(items);
  return (
    <div role="alert">
      {words && (
        <div className={cx(styles['bar'])}>
          <Icon name="circle-x" size={24} />
          <p className={cx(styles['words'])}>
            <strong>{words.title}</strong>
            <span>{words.detail}</span>
          </p>
          <Button variant="secondary" onClick={onSeen}>
            Vu
          </Button>
        </div>
      )}
    </div>
  );
}
