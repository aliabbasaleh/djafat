'use client';

import { cx } from '@djafat/ui';
import { Icon } from '@/components/ui-client';
import { mobileMoneyHint, type CheckoutMemory, type PaymentChoice as Choice } from '@/lib/checkout';
import styles from './Checkout.module.css';

/**
 * FEAT-028 (SPEC-028-01 R3, R8): « Paiement » before « Commander » — cash on delivery or mobile
 * money; the operator is chosen right after, when the order's methods are known (FEAT-028-Q01).
 */
export function PaymentChoice({
  value,
  memory,
  onChange,
}: {
  readonly value: Choice;
  readonly memory: CheckoutMemory;
  readonly onChange: (choice: Choice) => void;
}) {
  const options: ReadonlyArray<{
    value: Choice;
    icon: 'banknote' | 'smartphone';
    title: string;
    hint: string;
  }> = [
    {
      value: 'cash',
      icon: 'banknote',
      title: 'Espèces à la livraison',
      hint: 'Vous payez le livreur à la réception',
    },
    {
      value: 'mobile_money',
      icon: 'smartphone',
      title: 'Mobile money',
      hint: mobileMoneyHint(memory),
    },
  ];
  return (
    <fieldset className={styles['section']}>
      <legend className={styles['sectionTitle']}>Paiement</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={cx(styles['choice'], value === option.value && styles['choiceOn'])}
        >
          <input
            type="radio"
            name="paiement"
            value={option.value}
            className={styles['choiceInput']}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className={styles['rowIcon']} aria-hidden="true">
            <Icon name={option.icon} />
          </span>
          <span className={styles['rowText']}>
            <strong>{option.title}</strong>
            <small>{option.hint}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
