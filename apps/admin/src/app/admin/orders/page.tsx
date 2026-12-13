'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type AdminOrderSummary } from '@djafat/sdk';
import {
  Badge,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  Skeleton,
  Stack,
  cx,
  useMediaQuery,
} from '@djafat/ui';
import { Alert, Button, Select, Tabs } from '@/components/ui-client';
import { CARDS_QUERY, DataTable } from '@/components/DataTable';
import { OrderPanel } from '@/components/OrderPanel';
import { api } from '@/lib/api';
import { clearSession, getStoredUser, isFullAdmin } from '@/lib/auth-storage';
import { restaurantNames } from '@/lib/paging';
import {
  ORDER_TABS,
  mergedOrders,
  nextReading,
  orderLine,
  statesWithMore,
  tabCount,
  tabOf,
  type OrderLine,
  type PagedReading,
  type TabKey,
} from '@/lib/orders';
import styles from './page.module.css';

/** The server's page size for the admin list (`limit` ≤ 50). */
const PAGE = 50;
/** The unfiltered list: « Toutes ». */
const ALL = '';

type LoadState = 'loading' | 'ready' | 'error';
type Row = { readonly order: AdminOrderSummary; readonly line: OrderLine };

/** The states behind a tab; « Toutes » reads the unfiltered list. */
function statesOf(key: TabKey): readonly string[] {
  const tab = tabOf(key);
  return tab.statuses.length > 0 ? tab.statuses : [ALL];
}

const EVERY_STATE = [ALL, ...new Set(ORDER_TABS.flatMap((tab) => tab.statuses))];

/** The server's words when it gave some, else the network's (FE-15: in French since 0.40). */
const messageOf = (err: unknown): string | null =>
  err instanceof ApiClientError ? err.message : null;

/**
 * « Commandes » (FEAT-034, SPEC-034-02, SPEC-034-03): tabs by step with their number, each order
 * with its restaurant, its state in words, its total and its time; a touched order opens its
 * panel (`OrderPanel`), where a full admin may cancel it with a reason (ORD-01). The tab lives in
 * the address (`?onglet=nouvelles`) for the Accueil's links. The server filters by state and by
 * restaurant only (no search by number or date: the owner's list, FEAT-034-Q16).
 */
export default function AdminOrdersPage() {
  const router = useRouter();
  const narrow = useMediaQuery(CARDS_QUERY);
  const [tab, setTab] = useState<TabKey | null>(null);
  const [restaurantId, setRestaurantId] = useState('');
  const [restaurants, setRestaurants] = useState<ReadonlyArray<{ id: string; name: string }>>([]);
  const [namesRead, setNamesRead] = useState(false);
  const [counts, setCounts] = useState<Readonly<Record<string, number | null>>>({});
  const [readings, setReadings] = useState<Readonly<Record<string, PagedReading>>>({});
  const [state, setState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [message, setMessage] = useState<{
    readonly tone: 'success' | 'danger';
    readonly text: string;
  } | null>(null);
  const [open, setOpen] = useState<AdminOrderSummary | null>(null);
  const [canCancelOrders, setCanCancelOrders] = useState(false);
  // Only the latest reading may draw: a quick change of tab or restaurant drops the older answers.
  const tabTicket = useRef(0);
  const countsTicket = useRef(0);

  /** A lost session goes back to the sign-in, as on every page of the console. */
  const signedOut = useCallback(
    (err: unknown) => {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return true;
      }
      return false;
    },
    [router],
  );

  // R6: the tab from the address, once; who may cancel (full admins).
  useEffect(() => {
    setCanCancelOrders(isFullAdmin(getStoredUser()));
    setTab(tabOf(new URLSearchParams(window.location.search).get('onglet')).key);
  }, []);

  // R4, SC06: every restaurant, by name, for the choice and for each line — the admin list for a
  // full admin, the public catalogue for support (`lib/paging.ts`, FEAT-034-Q21).
  useEffect(() => {
    void restaurantNames(isFullAdmin(getStoredUser()), {
      admin: (page) => api.admin.restaurants.list({ page, limit: PAGE }),
      catalogue: (page) => api.catalog.listRestaurants({ page, limit: PAGE }),
    })
      .then(setRestaurants)
      .catch(signedOut)
      .finally(() => setNamesRead(true));
  }, [signedOut]);

  const names = useMemo(() => new Map(restaurants.map((r) => [r.id, r.name])), [restaurants]);

  const filter = useCallback(
    (status: string) => ({
      ...(status ? { status } : {}),
      ...(restaurantId ? { restaurantId } : {}),
    }),
    [restaurantId],
  );

  // R1: each state's total (one read each), for the tabs' numbers — per restaurant, not per tab.
  const readCounts = useCallback(async () => {
    const mine = ++countsTicket.current;
    const totals = await Promise.all(
      EVERY_STATE.map(async (status) => {
        try {
          const result = await api.admin.orders.list({ ...filter(status), limit: 1 });
          return [status, result.total] as const;
        } catch {
          return [status, null] as const;
        }
      }),
    );
    if (mine === countsTicket.current) setCounts(Object.fromEntries(totals));
  }, [filter]);

  // The first page of each state of the tab. `quiet`: read again without the loading state, so
  // the rows (and the button the panel gives the focus back to) stay in place.
  const readTab = useCallback(
    async (key: TabKey, quiet = false) => {
      const mine = ++tabTicket.current;
      if (!quiet) setState('loading');
      try {
        const entries = await Promise.all(
          statesOf(key).map(async (status) => {
            const result = await api.admin.orders.list({ ...filter(status), page: 1, limit: PAGE });
            const reading: PagedReading = { items: result.items, total: result.total, page: 1 };
            return [status, reading] as const;
          }),
        );
        if (mine !== tabTicket.current) return;
        setReadings(Object.fromEntries(entries));
        setState('ready');
      } catch (err) {
        if (mine !== tabTicket.current) return;
        if (signedOut(err)) return;
        setLoadError(messageOf(err));
        setState('error');
      }
    },
    [filter, signedOut],
  );

  useEffect(() => {
    if (tab !== null) void readTab(tab);
  }, [tab, readTab]);

  useEffect(() => {
    void readCounts();
  }, [readCounts]);

  function chooseTab(key: string) {
    const next = tabOf(key).key;
    setTab(next);
    setMessage(null);
    const url = new URL(window.location.href);
    if (next === 'toutes') url.searchParams.delete('onglet');
    else url.searchParams.set('onglet', next);
    window.history.replaceState(null, '', url);
  }

  // R5, SC07: the next page of each state that still has more, without an order twice.
  async function showMore() {
    const mine = tabTicket.current;
    setLoadingMore(true);
    try {
      const next = { ...readings };
      await Promise.all(
        statesWithMore(readings).map(async (status) => {
          const reading = readings[status]!;
          const page = await api.admin.orders.list({
            ...filter(status),
            page: reading.page + 1,
            limit: PAGE,
          });
          next[status] = nextReading(reading, page, PAGE);
        }),
      );
      if (mine === tabTicket.current) setReadings(next);
    } catch (err) {
      if (mine === tabTicket.current && !signedOut(err)) {
        setMessage({ tone: 'danger', text: messageOf(err) ?? 'Lecture impossible : réessayez.' });
      }
    } finally {
      setLoadingMore(false);
    }
  }

  /** SPEC-034-03 UI: closing the panel gives the focus back to its order — or to the page. */
  function closePanel() {
    const id = open?.id;
    setOpen(null);
    requestAnimationFrame(() => {
      if (document.activeElement && document.activeElement !== document.body) return;
      const row = id ? document.querySelector<HTMLElement>(`[data-order-id="${id}"]`) : null;
      (row ?? document.getElementById('contenu'))?.focus();
    });
  }

  const merged = mergedOrders(Object.values(readings));
  const now = Date.now();
  const rows: readonly Row[] = merged.visible.map((order) => ({
    order,
    line: orderLine(order, names, now),
  }));
  const tabs = ORDER_TABS.map((item) => {
    const count = tabCount(statesOf(item.key).map((status) => counts[status] ?? null));
    return { id: item.key, label: item.label, count: count ?? undefined };
  });

  return (
    <Stack gap="lg">
      <div className={cx(styles['header'])}>
        <Heading level={1}>Commandes</Heading>
      </div>

      {message ? (
        <Alert tone={message.tone} onDismiss={() => setMessage(null)}>
          {message.text}
        </Alert>
      ) : null}

      <div className={cx(styles['filters'])}>
        <Select
          label="Restaurant"
          value={restaurantId}
          onChange={(e) => setRestaurantId(e.target.value)}
        >
          <option value="">Tous les restaurants</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </Select>
        {narrow && tab !== null ? (
          <Select label="Étape" value={tab} onChange={(e) => chooseTab(e.target.value)}>
            {tabs.map((item) => (
              <option key={item.id} value={item.id}>
                {item.count === undefined ? item.label : `${item.label} (${item.count})`}
              </option>
            ))}
          </Select>
        ) : null}
      </div>

      {!narrow && tab !== null ? (
        <Tabs
          aria-label="Étapes des commandes"
          items={tabs}
          activeId={tab}
          onChange={chooseTab}
          countLabel={(n) => `${n} commande${n > 1 ? 's' : ''}`}
        />
      ) : null}

      <Stack
        gap="md"
        {...(!narrow && tab !== null
          ? { role: 'tabpanel', id: `tabpanel-${tab}`, 'aria-labelledby': `tab-${tab}` }
          : {})}
      >
        {state === 'loading' ? (
          <Stack gap="sm" aria-busy="true" aria-label="Chargement des commandes">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Stack>
        ) : null}

        {state === 'error' ? (
          <ErrorState
            title="Impossible de charger les commandes"
            {...(loadError ? { message: loadError } : {})}
            action={
              <Button variant="secondary" onClick={() => tab !== null && void readTab(tab)}>
                Réessayer
              </Button>
            }
          />
        ) : null}

        {state === 'ready' && rows.length === 0 ? (
          <EmptyState icon={<Icon name="receipt-text" size={24} />} title="Aucune commande." />
        ) : null}

        {state === 'ready' && rows.length > 0 ? (
          <>
            <DataTable
              columns={[
                {
                  header: 'Numéro',
                  render: ({ order }) => (
                    <button
                      type="button"
                      className={cx(styles['code'])}
                      data-order-id={order.id}
                      onClick={() => setOpen(order)}
                    >
                      {order.code}
                    </button>
                  ),
                },
                {
                  header: 'Restaurant',
                  // « Restaurant inconnu » only once the names are read (not while they load)
                  render: ({ line }) =>
                    namesRead ? line.restaurant : <Skeleton width={110} height={16} />,
                },
                {
                  header: 'État',
                  render: ({ line }) => <Badge tone={line.status.tone}>{line.status.words}</Badge>,
                },
                {
                  header: 'Total',
                  render: ({ line }) => <span className={cx(styles['number'])}>{line.total}</span>,
                },
                { header: 'Heure', render: ({ line }) => line.time },
              ]}
              rows={rows}
              keyFor={({ order }) => order.id}
            />
            {merged.hasMore ? (
              <div className={cx(styles['more'])}>
                <Button variant="secondary" loading={loadingMore} onClick={() => void showMore()}>
                  Afficher plus
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </Stack>

      {open ? (
        <OrderPanel
          summary={open}
          restaurant={namesRead ? (names.get(open.restaurantId) ?? 'Restaurant inconnu') : '…'}
          canCancelOrders={canCancelOrders}
          onClose={closePanel}
          onCancelled={(text) => {
            setMessage({ tone: 'success', text });
            if (tab !== null) void readTab(tab, true);
            void readCounts();
          }}
        />
      ) : null}
    </Stack>
  );
}
