'use client';

import { useState } from 'react';
import type { RestaurantOrderSummary } from '@djafat/sdk';
import { WIDE_QUERY, cx, useMediaQuery } from '@djafat/ui';
import { Tabs } from '@/components/ui-client';
import { OrderCard } from '@/components/OrderCard';
import { boardColumns, initialTab, ordersCountLabel, type BoardStep } from '@/lib/board';
import styles from './OrderBoard.module.css';

export interface OrderBoardProps {
  readonly orders: readonly RestaurantOrderSummary[];
  readonly now: number;
  readonly prepMin: number | null;
  /** The orders whose action is being sent. */
  readonly busy: ReadonlySet<string>;
  readonly onAccept: (order: RestaurantOrderSummary) => void;
  readonly onRefuse: (order: RestaurantOrderSummary) => void;
  readonly onReady: (order: RestaurantOrderSummary) => void;
}

/**
 * The kitchen's order board (FEAT-032, SPEC-032-01 R1 to R3): under 905 px, four tabs with their numbers and one
 * step at a time — the tab chosen at opening by `initialTab`, never changed by an arriving order; from 905 px,
 * the four steps side by side. Within a step, the API's order (the oldest first).
 */
export function OrderBoard({
  orders,
  now,
  prepMin,
  busy,
  onAccept,
  onRefuse,
  onReady,
}: OrderBoardProps) {
  const wide = useMediaQuery(WIDE_QUERY);
  const [tab, setTab] = useState<BoardStep>(() => initialTab(orders));
  const columns = boardColumns(orders);

  const cards = (list: readonly RestaurantOrderSummary[]) =>
    list.length === 0 ? (
      <p className={cx(styles['empty'])}>Aucune commande</p>
    ) : (
      list.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          now={now}
          prepMin={prepMin}
          busy={busy.has(order.id)}
          onAccept={onAccept}
          onRefuse={onRefuse}
          onReady={onReady}
        />
      ))
    );

  if (wide) {
    return (
      <div className={cx(styles['columns'])}>
        {columns.map((column) => (
          <section
            key={column.key}
            className={cx(styles['column'])}
            aria-labelledby={`step-${column.key}`}
          >
            <h2
              id={`step-${column.key}`}
              className={cx(
                styles['columnHead'],
                column.key === 'new' && column.orders.length > 0 && styles['alert'],
              )}
            >
              <span>{column.title}</span>
              <span className={cx(styles['count'])}>{column.orders.length}</span>
            </h2>
            {cards(column.orders)}
          </section>
        ))}
      </div>
    );
  }

  const current = columns.find((column) => column.key === tab) ?? columns[0];
  return (
    <div className={cx(styles['tabbed'])}>
      <Tabs
        variant="segmented"
        aria-label="Étapes des commandes"
        items={columns.map((column) => ({
          id: column.key,
          label: column.title,
          count: column.orders.length,
          alert: column.key === 'new',
        }))}
        activeId={tab}
        onChange={(id) => setTab(id as BoardStep)}
        countLabel={ordersCountLabel}
      />
      {current && (
        <div
          role="tabpanel"
          id={`tabpanel-${current.key}`}
          aria-labelledby={`tab-${current.key}`}
          className={cx(styles['cards'])}
        >
          {cards(current.orders)}
        </div>
      )}
    </div>
  );
}
