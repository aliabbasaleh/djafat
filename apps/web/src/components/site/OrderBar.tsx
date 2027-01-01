'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from 'next';
import { usePathname } from 'next/navigation';
import { ApiClientError, type CustomerOrderSummary } from '@djafat/sdk';
import { Icon, PageLink as Link } from '@djafat/ui';
import { api } from '@/lib/api';
import { announceCourierLeft, courierLeft } from '@/lib/courier-left';
import {
  followedOrderId,
  isTrackingPage,
  orderBarView,
  rereadOnNavigation,
  trackedOrderId,
} from '@/lib/order-bar';
import { useRoomRealtime, type RealtimeChange } from '@/lib/realtime';
import { useSession } from './useSession';
import styles from './OrderBar.module.css';

/** The room the phone's bar takes above the tabs (its height), for the bars stacked over it. */
const PHONE_SPACE = '48px';
/** The live room's (re)connection right after a read brings nothing new (review #5). */
const CONNECT_AFTER_READ_MS = 2_000;

/**
 * FEAT-042 (SPEC-042-02): « Commande en cours · En route › » on every page but an order's own —
 * a fixed bar above the tabs on a phone, a strip under the site's bar on a computer (it lives in
 * the `<header>`, whose measured height then includes it).
 *
 * What it shows always comes from `GET /orders/mine` (R3): read at the start, on a signal from the
 * most recent order's live room, when the tab comes back, and on a change of page — at most every
 * 15 s, except when leaving an order's page (an order was just placed or changed there).
 *
 * FEAT-051 (SPEC-051-05, F-11): a read that finds the courier gone with an order says so to the
 * page (`CourierLeftMessage`).
 */
export function OrderBar() {
  const pathname = usePathname();
  const { authed } = useSession();
  const [items, setItems] = useState<readonly CustomerOrderSummary[] | null>(null);
  const lastReadAt = useRef<number | null>(null);
  const previousPath = useRef<string | null>(null);
  /** The latest read: an older answer arriving after it is dropped (R3, review #10). */
  const latestRead = useRef(0);
  const currentPath = useRef(pathname);
  currentPath.current = pathname;
  /** FEAT-051: the list as last read, and the orders whose own page was open since. */
  const known = useRef<readonly CustomerOrderSummary[] | null>(null);
  const watched = useRef(new Set<string>());

  const show = useCallback((next: readonly CustomerOrderSummary[] | null) => {
    const left = next ? courierLeft(known.current, next, watched.current) : [];
    known.current = next;
    // The page open now stays watched: this read may have left before it opened.
    const open = trackedOrderId(currentPath.current);
    watched.current = new Set(open ? [open] : []);
    setItems(next);
    left.forEach(announceCourierLeft);
  }, []);

  const read = useCallback(async (): Promise<void> => {
    lastReadAt.current = Date.now();
    const mine = ++latestRead.current;
    try {
      const page = await api.orders.listMine({ page: 1, limit: 20 });
      if (mine === latestRead.current) show(page.items);
    } catch (err) {
      // R4: a session that is over removes the bar; anything else keeps what it showed.
      if (mine === latestRead.current && err instanceof ApiClientError && err.status === 401) {
        show(null);
      }
    }
  }, [show]);

  // The session, and a change of page (R2, `rereadOnNavigation`).
  useEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;
    const open = trackedOrderId(pathname);
    if (open) watched.current.add(open);
    if (!authed) {
      latestRead.current++;
      show(null);
      lastReadAt.current = null;
      return;
    }
    if (
      rereadOnNavigation({
        previousPath: previous,
        pathname,
        lastReadAt: lastReadAt.current,
        now: Date.now(),
      })
    ) {
      void read();
    }
  }, [authed, pathname, read, show]);

  // Back on the tab — not on an order's own page, where the bar does not show.
  useEffect(() => {
    if (!authed) return;
    const onVisible = (): void => {
      if (document.visibilityState === 'visible' && !isTrackingPage(currentPath.current)) {
        void read();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [authed, read]);

  // A signal from the live room: an event always reads; the room's (re)connection only when the
  // last read is not that recent (it rereads to catch up after an outage, docs/27 §18).
  const onLive = useCallback(
    (change: RealtimeChange): Promise<void> | undefined => {
      const last = lastReadAt.current;
      if (change === 'connect' && last !== null && Date.now() - last < CONNECT_AFTER_READ_MS) {
        return undefined;
      }
      return read();
    },
    [read],
  );

  const onTrackingPage = isTrackingPage(pathname);
  const followed = authed && items && !onTrackingPage ? followedOrderId(items) : null;
  useRoomRealtime(followed ? `order:${followed}` : null, onLive);

  const view = authed && items && !onTrackingPage ? orderBarView(items) : null;

  // SPEC-042-02 point 6: the bars stacked over it on a phone, and the page's end, make room.
  const shown = view !== null;
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--djafat-order-bar-space', shown ? PHONE_SPACE : '0px');
  }, [shown]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('--djafat-order-bar-space');
    },
    [],
  );

  if (!view) return null;
  return (
    // FEAT-045 (SPEC-045-04 R3): a built link (`/commandes/<id>`), typed where it is given.
    <Link href={view.href as Route} className={styles['bar']}>
      <span className={styles['inner']}>
        <span className={styles['live']} aria-hidden="true" />
        <span className={styles['text']}>{view.text}</span>
        <Icon name="chevron-right" size={20} />
      </span>
    </Link>
  );
}
