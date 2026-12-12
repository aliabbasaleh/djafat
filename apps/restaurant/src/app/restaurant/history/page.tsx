'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type RestaurantOrderSummary } from '@djafat/sdk';
import {
  Heading,
  Icon,
  Stack,
  EmptyState,
  ErrorState,
  Skeleton,
  Badge,
  cx,
  useMediaQuery,
} from '@djafat/ui';
import { Button, Select } from '@/components/ui-client';
import { DataTable, Pagination } from '@/components/DataTable';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { formatMoney, formatDateTime } from '@/lib/format';
import { statusLabel, statusTone } from '@/lib/order-status';
import styles from '@/components/ListPage.module.css';
import own from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';
const LIMIT = 20;
const HISTORY_STATUSES = ['delivered', 'cancelled', 'rejected', 'expired'] as const;

/** SPEC-032-08 R1: the table from 600 px; under it, one card per order. */
const TABLE_QUERY = '(min-width: 600px)';

/**
 * Terminal orders only (Bloc 10, docs/33 §history) — the live board (`/restaurant`) already covers everything still
 * in flight. One status at a time: `listOrdersForRestaurant` is single-status in history mode (docs/33
 * §order-board). FEAT-032 (SPEC-032-08 R1): a table from 600 px, a card per order under it; the filter stays.
 */
export default function OrderHistoryPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [items, setItems] = useState<RestaurantOrderSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<(typeof HISTORY_STATUSES)[number]>('delivered');
  const table = useMediaQuery(TABLE_QUERY);

  const load = useCallback(
    async (p: number, s: (typeof HISTORY_STATUSES)[number]) => {
      setState('loading');
      try {
        const result = await api.restaurant.orders.list({ status: s, page: p, limit: LIMIT });
        setItems([...result.items]);
        setTotal(result.total);
        setPage(result.page);
        setState('ready');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setState('error');
      }
    },
    [router],
  );

  useEffect(() => {
    void load(1, status);
    // intentionally run once on mount only — `status`/`load` changes are
    // driven by the filter form's own submit handler, not by this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only by design (see comment above)
  }, []);

  return (
    <Stack gap="lg">
      <div className={cx(styles['header'])}>
        <Heading level={1}>Historique</Heading>
      </div>

      <form
        className={cx(styles['filterRow'])}
        onSubmit={(e) => {
          e.preventDefault();
          void load(1, status);
        }}
      >
        <Select
          label="Statut"
          value={status}
          onChange={(e) => setStatus(e.target.value as (typeof HISTORY_STATUSES)[number])}
        >
          {HISTORY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </Select>
        <Button type="submit">Filtrer</Button>
      </form>

      {state === 'loading' && (
        <Stack gap="sm" aria-busy="true" aria-label="Chargement de l’historique">
          <Skeleton height={40} />
          <Skeleton height={200} radius="8px" />
        </Stack>
      )}

      {state === 'error' && (
        <ErrorState
          title="Impossible de charger l’historique"
          action={<Button onClick={() => void load(page, status)}>Réessayer</Button>}
        />
      )}

      {state === 'ready' && items.length === 0 && (
        <EmptyState
          icon={<Icon name="receipt-text" size={24} />}
          title="Aucune commande"
          message="Rien pour ce statut."
        />
      )}

      {state === 'ready' && items.length > 0 && (
        <>
          {!table && (
            <ul className={cx(own['cards'])}>
              {items.map((o) => (
                <li key={o.id} className={cx(own['card'])}>
                  <span className={cx(own['code'])}>{o.code}</span>
                  <Badge tone={statusTone(o.status)}>{statusLabel(o.status)}</Badge>
                  <span className={cx(own['date'])}>{formatDateTime(o.createdAt)}</span>
                  <span className={cx(own['total'])}>{formatMoney(o.total)}</span>
                </li>
              ))}
            </ul>
          )}
          {table && (
            <DataTable
              keyFor={(o) => o.id}
              rows={items}
              columns={[
                { header: 'Code', render: (o) => o.code },
                {
                  header: 'Statut',
                  render: (o) => <Badge tone={statusTone(o.status)}>{statusLabel(o.status)}</Badge>,
                },
                { header: 'Total', render: (o) => formatMoney(o.total) },
                { header: 'Créée le', render: (o) => formatDateTime(o.createdAt) },
              ]}
            />
          )}
          <Pagination
            page={page}
            limit={LIMIT}
            total={total}
            onPageChange={(p) => void load(p, status)}
          />
        </>
      )}
    </Stack>
  );
}
