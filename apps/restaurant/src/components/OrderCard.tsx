'use client';

import type { RestaurantOrderSummary } from '@djafat/sdk';
import { Icon, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { ageText, arrivedAt, cardAction, minutesSince, prepTimer, stepOf } from '@/lib/board';
import { formatMoney } from '@/lib/format';
import styles from './OrderCard.module.css';

export interface OrderCardProps {
  readonly order: RestaurantOrderSummary;
  readonly now: number;
  /** The restaurant's preparation time (SPEC-032-01 R5); null until read. */
  readonly prepMin: number | null;
  readonly busy: boolean;
  readonly onAccept: (order: RestaurantOrderSummary) => void;
  readonly onRefuse: (order: RestaurantOrderSummary) => void;
  readonly onReady: (order: RestaurantOrderSummary) => void;
}

/**
 * One order on the board (FEAT-032, SPEC-032-01 R4 to R6): its number on one line, its dishes and options, its
 * total and the action of its step — no badge, the column or the tab says the step. An order in preparation
 * shows its minutes against the preparation time, in words as well as in colour. Items and total stay a frozen
 * snapshot (docs/22 §9): a card never edits the order.
 */
export function OrderCard({
  order,
  now,
  prepMin,
  busy,
  onAccept,
  onRefuse,
  onReady,
}: OrderCardProps) {
  const step = stepOf(order.status);
  const action = cardAction(order.status);
  const elapsed = minutesSince(arrivedAt(order), now);
  const timer = step === 'prep' ? prepTimer(elapsed, prepMin) : null;
  const time = timer ? timer.text : step === 'new' ? ageText(elapsed) : `Il y a ${elapsed} min`;
  const timeIcon = timer ? (timer.level === 'late' ? 'triangle-alert' : 'timer') : 'clock';

  return (
    <article
      className={cx(
        styles['card'],
        step === 'new' && styles['new'],
        timer?.level === 'soon' && styles['soon'],
        timer?.level === 'late' && styles['late'],
      )}
      aria-label={`Commande ${order.code}`}
    >
      <div className={cx(styles['head'])}>
        <span className={cx(styles['code'])}>{order.code}</span>
        <span className={cx(styles['time'], timer && styles[`time-${timer.level}`])}>
          <Icon name={timeIcon} size={16} />
          {time}
        </span>
      </div>
      {timer?.lateText && <span className={cx(styles['lateFlag'])}>{timer.lateText}</span>}

      <ul className={cx(styles['items'])}>
        {order.items.map((item, index) => (
          <li key={index}>
            <span className={cx(styles['qty'])}>{item.quantity}×</span> {item.name}
            {item.options.length > 0 && (
              <span className={cx(styles['options'])}>{item.options.join(', ')}</span>
            )}
          </li>
        ))}
      </ul>

      <div className={cx(styles['total'])}>
        <span>Total</span>
        <span className={cx(styles['amount'])}>{formatMoney(order.total)}</span>
      </div>

      {action?.kind === 'answer' && (
        <div className={cx(styles['answer'])}>
          <Button size="lg" loading={busy} disabled={busy} onClick={() => onAccept(order)}>
            {action.accept}
          </Button>
          <Button size="lg" variant="secondary" disabled={busy} onClick={() => onRefuse(order)}>
            {action.refuse}
          </Button>
        </div>
      )}
      {action?.kind === 'ready' && (
        <div className={cx(styles['single'])}>
          <Button size="lg" loading={busy} disabled={busy} onClick={() => onReady(order)}>
            {action.label}
          </Button>
        </div>
      )}
      {action?.kind === 'wait' && (
        <p className={cx(styles['wait'])}>
          <Icon name={step === 'ready' ? 'bike' : 'route'} size={20} />
          {action.text}
        </p>
      )}
    </article>
  );
}
