'use client';

import { useState } from 'react';
import { useToast } from '@djafat/ui';
import { formatMoney } from '@/lib/format';
import { siteCart } from '@/lib/site-cart';
import type { SiteCartLine } from '@/lib/site-cart-store';
import { LineStepper } from './LineStepper';
import { CHANGE_FAILED } from './useConfirmRemove';
import styles from './Cart.module.css';

/**
 * FEAT-041 (SPEC-041-03 point 4, 5): the lines of the page's cart — name, choices, « − N + »,
 * price. « − » at 1 asks « Retirer ce plat ? » first (`ask`).
 */
export function CartLines({
  lines,
  currency,
  onAskRemove,
}: {
  readonly lines: readonly SiteCartLine[];
  readonly currency: string;
  readonly onAskRemove: (line: SiteCartLine) => void;
}) {
  const { show } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function change(line: SiteCartLine, quantity: number) {
    setBusyKey(line.key);
    const ok = await siteCart.setQuantity(line.key, quantity);
    setBusyKey(null);
    if (!ok) show(CHANGE_FAILED, { tone: 'danger', key: 'cart' });
  }

  return (
    <ul className={styles['lines']}>
      {lines.map((line) => (
        <li key={line.key} className={styles['line']}>
          <div className={styles['lineText']}>
            <span className={styles['lineName']}>{line.name}</span>
            {line.optionNames.length > 0 && (
              <span className={styles['lineOptions']}>{line.optionNames.join(', ')}</span>
            )}
            <span className={styles['linePrice']}>
              {formatMoney({
                minor: (line.unitMinor * BigInt(line.quantity)).toString(),
                currency,
              })}
            </span>
          </div>
          <LineStepper
            name={line.name}
            quantity={line.quantity}
            busy={busyKey === line.key}
            onMinus={() =>
              line.quantity <= 1 ? onAskRemove(line) : void change(line, line.quantity - 1)
            }
            onPlus={() => void change(line, line.quantity + 1)}
          />
        </li>
      ))}
    </ul>
  );
}
