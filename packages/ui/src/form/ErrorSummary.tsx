'use client';

import { useId } from 'react';
import { Icon } from '../icons/Icon.js';
import styles from './Form.module.css';

export interface ErrorSummaryItem {
  readonly key: string;
  /** The field's message, as shown under it. */
  readonly message: string;
  /** Puts the focus on the field. */
  readonly onSelect: () => void;
}

/**
 * FEAT-029 (SPEC-029-02 R5): at the top of a long form, after sending, « 2
 * points à corriger » and the messages, each a button that takes the focus to
 * its field. The messages announce themselves under their fields; this box is
 * a named region, the focus goes to the first faulty field, not here.
 */
export function ErrorSummary({
  title,
  items,
}: {
  readonly title: string;
  readonly items: readonly ErrorSummaryItem[];
}) {
  const titleId = useId();
  if (items.length === 0) return null;
  return (
    <section className={styles['summary']} aria-labelledby={titleId}>
      <p id={titleId} className={styles['summaryTitle']}>
        <Icon name="circle-alert" size={20} />
        {title}
      </p>
      <ul className={styles['summaryList']}>
        {items.map((item) => (
          <li key={item.key}>
            <button type="button" className={styles['summaryLink']} onClick={item.onSelect}>
              {item.message}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
