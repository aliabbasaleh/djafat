'use client';

import { useEffect, useRef } from 'react';
import type { IconName } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { ACCOUNT_TYPES, type AccountType } from '@/lib/account';
import styles from './account.module.css';

/** FEAT-029 (SPEC-029-01 R5, SPEC-029-04 R1): drawn icons, no emoji on the site. */
const TYPE_ICONS: Readonly<Record<AccountType, IconName>> = {
  customer: 'utensils',
  courier: 'bike',
  restaurant: 'store',
};

/**
 * Step 1 of « Créer un compte » (FEAT-022-VIS01, SPEC-022-01 R1): three
 * cards, Client, Livreur, Restaurant, each with its drawn icon (FEAT-029).
 * Back from a form (« Retour »), the question takes the focus again.
 */
export function AccountTypeChoice({
  onChoose,
  focusTitle,
}: {
  readonly onChoose: (type: AccountType) => void;
  readonly focusTitle: boolean;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) title.current?.focus();
  }, [focusTitle]);

  return (
    <div className={styles['panel']}>
      <h2 ref={title} tabIndex={-1} className={styles['stepTitle']}>
        Quel compte voulez-vous créer ?
      </h2>
      <div className={styles['typeList']}>
        {ACCOUNT_TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            className={styles['typeCard']}
            onClick={() => onChoose(type.id)}
          >
            <span className={styles['typeIcon']} aria-hidden="true">
              <Icon name={TYPE_ICONS[type.id]} size={24} />
            </span>
            <span className={styles['typeText']}>
              <span className={styles['typeTitle']}>{type.title}</span>
              <span className={styles['typeDescription']}>{type.description}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
