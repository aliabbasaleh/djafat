'use client';

import type { ReactNode } from 'react';
import { Text, cx, useMediaQuery } from '@djafat/ui';
import { Button } from './ui-client';
import styles from './DataTable.module.css';

export interface Column<T> {
  /** An empty header marks the row's actions: at the end of a card, without a label. */
  readonly header: string;
  readonly render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  readonly columns: readonly Column<T>[];
  readonly rows: readonly T[];
  readonly keyFor: (row: T) => string;
}

/** FEAT-034 (SPEC-034-05 R4): under 600 px a list reads as cards. */
export const CARDS_QUERY = '(max-width: 599px)';

/**
 * The one table every admin list page shares (Bloc 9, docs/30 §admin-web).
 * Plain semantic `<table>` — no component for this exists in `@djafat/ui`
 * yet, and one table used four times does not justify inventing a new
 * design-system primitive (`NE PAS créer un deuxième design system`, same
 * reasoning the mandate applies elsewhere). Wide content scrolls inside its
 * own container — the page body never scrolls sideways.
 *
 * FEAT-034 (SPEC-034-05 R4): on a phone (under 600 px) the same rows become a list of cards — the
 * first column as the card's title, each other column with its header as a label, the actions
 * (empty header) at the end — in the table's reading order.
 */
export function DataTable<T>({ columns, rows, keyFor }: DataTableProps<T>) {
  const cards = useMediaQuery(CARDS_QUERY);
  if (cards) {
    const [title, ...rest] = columns;
    const fields = rest.filter((c) => c.header !== '');
    const actions = rest.filter((c) => c.header === '');
    return (
      <ul className={cx(styles['cards'])}>
        {rows.map((row) => (
          <li key={keyFor(row)} className={cx(styles['card'])}>
            {title ? <div className={cx(styles['cardTitle'])}>{title.render(row)}</div> : null}
            {fields.length > 0 ? (
              <dl className={cx(styles['fields'])}>
                {fields.map((c, i) => (
                  <div key={`${c.header}-${i}`} className={cx(styles['field'])}>
                    <dt>{c.header}</dt>
                    <dd>{c.render(row)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {actions.map((c, i) => (
              <div key={`action-${i}`} className={cx(styles['cardActions'])}>
                {c.render(row)}
              </div>
            ))}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className={cx(styles['scroll'])}>
      <table className={cx(styles['table'])}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={`${c.header}-${i}`} scope="col">
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={keyFor(row)}>
              {columns.map((c, i) => (
                <td key={`${c.header}-${i}`}>{c.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface PaginationProps {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly onPageChange: (page: number) => void;
  readonly busy?: boolean;
}

export function Pagination({ page, limit, total, onPageChange, busy }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className={cx(styles['pagination'])}>
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1 || busy}
        onClick={() => onPageChange(page - 1)}
      >
        Précédent
      </Button>
      <Text size="small" tone="secondary">
        Page {page} / {totalPages} — {total} résultat{total > 1 ? 's' : ''}
      </Text>
      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages || busy}
        onClick={() => onPageChange(page + 1)}
      >
        Suivant
      </Button>
    </div>
  );
}
