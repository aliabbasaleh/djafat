'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ApiClientError,
  type CustomerOrderSummary,
  type RestaurantAvailabilityStatus,
} from '@djafat/sdk';
import { Container, Heading, Stack, EmptyState, ErrorState, Skeleton, cx } from '@djafat/ui';
import { Alert, Button, Icon } from '@/components/ui-client';
import { useReorder } from '@/components/useReorder';
import { api } from '@/lib/api';
import { clearSession, isAuthenticated } from '@/lib/auth-storage';
import { loadCatalogIndex } from '@/lib/catalog-index';
import { formatMoney } from '@/lib/format';
import { dishesLine, orderDate, orderStatusLabel, splitOrders } from '@/lib/my-orders';
import { reorderOffer } from '@/lib/reorder';
import styles from './MyOrders.module.css';

/** R1: twenty at a time. */
const PAGE_SIZE = 20;

type State =
  | { readonly kind: 'loading' }
  | { readonly kind: 'visitor' }
  | { readonly kind: 'error' }
  | {
      readonly kind: 'ready';
      readonly items: readonly CustomerOrderSummary[];
      readonly total: number;
      readonly page: number;
    };

/**
 * FEAT-027 (SPEC-027-05): « Mes commandes » — the customer's orders, those in progress first with
 * « Suivre », then the past ones with « Recommander », which puts the order's dishes back in the
 * cart (asking first when the cart has dishes) and opens it. FEAT-043 (SPEC-043-02): the dishes are
 * checked first (`useReorder`); a closed restaurant says « Fermé pour le moment », one no longer
 * on the site has no button.
 */
export function MyOrders() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [names, setNames] = useState<Readonly<Record<string, string>>>({});
  /** SPEC-043-02 point 6: `null` until the public list is read (or if it cannot be). */
  const [availability, setAvailability] = useState<Readonly<
    Record<string, RestaurantAvailabilityStatus>
  > | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const reorder = useReorder();

  const load = useCallback(async () => {
    if (!isAuthenticated()) {
      setState({ kind: 'visitor' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      const page = await api.orders.listMine({ page: 1, limit: PAGE_SIZE });
      setState({ kind: 'ready', items: page.items, total: page.total, page: 1 });
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        setState({ kind: 'visitor' });
        return;
      }
      setState({ kind: 'error' });
    }
  }, []);

  useEffect(() => {
    void load();
    const onAuth = () => void load();
    window.addEventListener('djafat:auth-changed', onAuth);
    return () => window.removeEventListener('djafat:auth-changed', onAuth);
  }, [load]);

  // R7: the restaurants' names from the public list; unknown: « Restaurant ».
  useEffect(() => {
    loadCatalogIndex(api)
      .then((catalog) => {
        setNames(catalog.nameById);
        setAvailability(catalog.availabilityById);
      })
      .catch(() => {
        setNames({});
        setAvailability(null);
      });
  }, []);

  async function loadMore() {
    if (state.kind !== 'ready') return;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const next = await api.orders.listMine({ page: state.page + 1, limit: PAGE_SIZE });
      setState((current) => {
        if (current.kind !== 'ready') return current;
        const known = new Set(current.items.map((order) => order.id));
        return {
          kind: 'ready',
          items: [...current.items, ...next.items.filter((order) => !known.has(order.id))],
          total: next.total,
          page: current.page + 1,
        };
      });
    } catch {
      setMoreFailed(true);
    } finally {
      setLoadingMore(false);
    }
  }

  if (state.kind === 'loading') {
    return (
      <Container as="main" className={cx(styles['main'])} aria-busy="true" aria-label="Chargement">
        <Skeleton width={200} height={32} />
        <Skeleton height={112} radius="16px" className={cx(styles['skeletonRow'])} />
        <Skeleton height={112} radius="16px" className={cx(styles['skeletonRow'])} />
      </Container>
    );
  }

  if (state.kind === 'visitor') {
    return (
      <Container as="main" className={cx(styles['main'])}>
        <EmptyState
          icon={<Icon name="receipt-text" size={24} />}
          title="Connectez-vous pour voir vos commandes"
          action={<Button href="/compte?redirect=%2Fcommandes">Se connecter</Button>}
        />
      </Container>
    );
  }

  if (state.kind === 'error') {
    return (
      <Container as="main" className={cx(styles['main'])}>
        <ErrorState
          title="Impossible de charger vos commandes"
          action={<Button onClick={() => void load()}>Réessayer</Button>}
        />
      </Container>
    );
  }

  const { current, past } = splitOrders(state.items);
  const restaurantOf = (order: CustomerOrderSummary) => names[order.restaurantId] ?? 'Restaurant';

  if (current.length === 0 && past.length === 0) {
    return (
      <Container as="main" className={cx(styles['main'])}>
        <EmptyState
          icon={<Icon name="receipt-text" size={24} />}
          title="Vous n’avez pas encore commandé"
          action={<Button href="/restaurants">Voir les restaurants</Button>}
        />
      </Container>
    );
  }

  return (
    <Container as="main" maxWidth={720} className={cx(styles['main'])}>
      <Stack gap="lg">
        <Heading level={1}>Mes commandes</Heading>
        {reorder.message && <Alert tone={reorder.message.tone}>{reorder.message.text}</Alert>}

        {current.length > 0 && (
          <section className={styles['section']} aria-labelledby="commandes-en-cours">
            <h2 id="commandes-en-cours" className={styles['sectionTitle']}>
              En cours
            </h2>
            {current.map((order) => (
              <OrderCard key={order.id} order={order} restaurant={restaurantOf(order)} live>
                <Button href={`/commandes/${order.id}`} size="sm">
                  Suivre
                </Button>
              </OrderCard>
            ))}
          </section>
        )}

        {past.length > 0 && (
          <section className={styles['section']} aria-labelledby="commandes-passees">
            <h2 id="commandes-passees" className={styles['sectionTitle']}>
              Passées
            </h2>
            {past.map((order) => (
              <OrderCard key={order.id} order={order} restaurant={restaurantOf(order)}>
                <ReorderAction
                  offer={reorderOffer(availability, order.restaurantId)}
                  busy={reorder.busyId === order.id}
                  disabled={reorder.busyId !== null && reorder.busyId !== order.id}
                  onReorder={() => reorder.start(order.id)}
                />
              </OrderCard>
            ))}
          </section>
        )}

        {state.items.length < state.total && (
          <div className={styles['more']}>
            {moreFailed && <Alert tone="danger">Impossible de charger la suite</Alert>}
            <Button variant="secondary" loading={loadingMore} onClick={() => void loadMore()}>
              Voir plus
            </Button>
          </div>
        )}
      </Stack>

      {reorder.dialog}
    </Container>
  );
}

/**
 * SPEC-043-02 points 4 and 5: « Recommander »; « Fermé pour le moment » in its place (a text, not a
 * disabled button); or nothing for a restaurant no longer on the site.
 */
function ReorderAction({
  offer,
  busy,
  disabled,
  onReorder,
}: {
  readonly offer: 'reorder' | 'closed' | 'none';
  readonly busy: boolean;
  readonly disabled: boolean;
  readonly onReorder: () => void;
}) {
  if (offer === 'none') return null;
  if (offer === 'closed') return <span className={styles['closed']}>Fermé pour le moment</span>;
  return (
    <Button variant="secondary" size="sm" loading={busy} disabled={disabled} onClick={onReorder}>
      Recommander
    </Button>
  );
}

/** R2, R3: the state's tone — in progress, delivered, or stopped (cancelled, refused, expired). */
function statusTone(order: CustomerOrderSummary, live: boolean): string | undefined {
  if (live) return styles['statusLive'];
  return order.status === 'delivered' ? styles['statusDone'] : undefined;
}

/**
 * R2, R3 (VIS04): one order — an article named by its restaurant and its number. In progress:
 * « Suivre » beside the number and date; past: the total there, « Recommander » under it.
 */
function OrderCard({
  order,
  restaurant,
  live = false,
  children,
}: {
  readonly order: CustomerOrderSummary;
  readonly restaurant: string;
  readonly live?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <article className={styles['order']} aria-label={`${restaurant}, commande ${order.code}`}>
      <div className={styles['orderHead']}>
        <strong className={styles['restaurant']}>{restaurant}</strong>
        <span className={cx(styles['status'], statusTone(order, live))}>
          {orderStatusLabel(order.status)}
        </span>
      </div>
      <p className={styles['dishes']}>{dishesLine(order.items)}</p>
      <div className={styles['orderFoot']}>
        <span className={styles['meta']}>
          {order.code} · {orderDate(order.placedAt ?? order.createdAt)}
        </span>
        {live ? children : <strong className={styles['total']}>{formatMoney(order.total)}</strong>}
      </div>
      {!live && <div className={styles['orderAction']}>{children}</div>}
    </article>
  );
}
