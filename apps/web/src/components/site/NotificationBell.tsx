'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Route } from 'next';
import { PageLink as Link } from '@djafat/ui';
import { usePathname, useRouter } from 'next/navigation';
import type { AppNotification } from '@djafat/sdk';
import { Popover, VisuallyHidden, cx } from '@djafat/ui';
import { Button, Icon } from '@/components/ui-client';
import { api } from '@/lib/api';
import { loadCatalogIndex } from '@/lib/catalog-index';
import {
  bellLabel,
  notificationOrderId,
  notificationTitle,
  timeAgo,
  unreadBadge,
} from '@/lib/site-notifications';
import styles from './SiteHeader.module.css';

/** R2: the panel shows the ten latest. */
const LATEST = 10;
/**
 * The customer's orders read to name a notification's restaurant and number: the API's largest
 * page (`OrdersCustomerQuerySchema`, `limit` from 1 to 25). An older order's notification shows
 * neither (« Erreurs et cas limites »: an order the list does not hold).
 */
const ORDERS_READ = 25;

type PanelState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | {
      readonly kind: 'ready';
      readonly items: readonly AppNotification[];
      /** « Chez Fatimé · DJF-… » (SPEC-027-03-SC02), by order id, for the customer's own orders. */
      readonly orders: Readonly<Record<string, string>>;
    };

/** The restaurant and number of each of the customer's recent orders; nothing if they cannot be read. */
async function orderLines(): Promise<Record<string, string>> {
  try {
    const [page, catalog] = await Promise.all([
      api.orders.listMine({ limit: ORDERS_READ }),
      loadCatalogIndex(api).catch(() => null),
    ]);
    return Object.fromEntries(
      page.items.map((order) => [
        order.id,
        `${catalog?.nameById[order.restaurantId] ?? 'Restaurant'} · ${order.code}`,
      ]),
    );
  } catch {
    return {};
  }
}

/**
 * FEAT-027 (SPEC-027-03): the bell of a signed-in customer — the unread count (read on each page,
 * on coming back to the browser tab and after each « lue », never on a timer) and the panel of the
 * latest notifications. Touching one marks it read and opens its order.
 */
export function NotificationBell() {
  const router = useRouter();
  const pathname = usePathname();
  const [unread, setUnread] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<PanelState>({ kind: 'loading' });

  const readCount = useCallback(async () => {
    try {
      setUnread((await api.notifications.unreadCount()).unread);
    } catch {
      setUnread(null);
    }
  }, []);

  // R4: on each page (the bar stays mounted across pages), and back on the browser tab.
  useEffect(() => {
    void readCount();
  }, [pathname, readCount]);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void readCount();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [readCount]);

  const loadPanel = useCallback(async () => {
    setPanel({ kind: 'loading' });
    try {
      const [page, orders] = await Promise.all([
        api.notifications.list({ limit: LATEST }),
        orderLines(),
      ]);
      setPanel({ kind: 'ready', items: page.items, orders });
    } catch {
      setPanel({ kind: 'error' });
    }
  }, []);

  const close = useCallback(() => setOpen(false), []);

  function toggle() {
    if (open) {
      close();
      return;
    }
    setOpen(true);
    void loadPanel();
  }

  async function openNotification(notification: AppNotification) {
    const orderId = notificationOrderId(notification);
    close();
    if (!notification.readAt) {
      try {
        await api.notifications.markRead(notification.id);
      } catch {
        // « Erreurs »: the order opens anyway; the count is read again on the next page.
      }
      void readCount();
    }
    router.push((orderId ? `/commandes/${encodeURIComponent(orderId)}` : '/commandes') as Route);
  }

  const badge = unreadBadge(unread);
  const now = Date.now();

  return (
    <Popover
      open={open}
      onClose={close}
      label="Notifications"
      className={cx(styles['panel'], styles['panelEnd'])}
      trigger={
        <button
          type="button"
          className={styles['iconButton']}
          aria-label={bellLabel(unread)}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={toggle}
        >
          <Icon name="bell" size={24} />
          {badge && (
            <span className={styles['badge']} aria-hidden="true">
              {badge}
            </span>
          )}
        </button>
      }
    >
      <h2 className={styles['panelTitle']}>Notifications</h2>
      {panel.kind === 'loading' && <p className={styles['panelNote']}>Chargement…</p>}
      {panel.kind === 'error' && (
        <>
          <p className={styles['panelError']} role="alert">
            Impossible de charger les notifications
          </p>
          <div className={styles['panelActions']}>
            <Button variant="secondary" size="sm" onClick={() => void loadPanel()}>
              Réessayer
            </Button>
          </div>
        </>
      )}
      {panel.kind === 'ready' && panel.items.length === 0 && (
        <p className={styles['panelNote']}>Aucune notification pour le moment</p>
      )}
      {panel.kind === 'ready' &&
        panel.items.map((notification) => {
          const orderId = notificationOrderId(notification);
          const order = orderId ? panel.orders[orderId] : undefined;
          const when = timeAgo(notification.createdAt, now);
          return (
            <button
              key={notification.id}
              type="button"
              className={styles['panelRow']}
              onClick={() => void openNotification(notification)}
            >
              <span
                className={notification.readAt ? styles['readDot'] : styles['unreadDot']}
                aria-hidden="true"
              />
              <span className={styles['panelMeta']}>
                <strong>
                  {notificationTitle(notification.type)}
                  {!notification.readAt && <VisuallyHidden>, non lue</VisuallyHidden>}
                </strong>
                <small>{order ? `${order} · ${when}` : when}</small>
              </span>
              <span className={styles['panelChevron']} aria-hidden="true">
                <Icon name="chevron-right" size={20} />
              </span>
            </button>
          );
        })}
      <Link href="/commandes" className={styles['panelLink']} onClick={close}>
        Voir mes commandes
      </Link>
    </Popover>
  );
}
