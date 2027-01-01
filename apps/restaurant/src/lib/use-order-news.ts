'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RestaurantOrderSummary } from '@djafat/sdk';
import { api } from './api';
import {
  NO_NEWS,
  goneOrders,
  markRead,
  markSeen,
  newsKey,
  parseNews,
  readBoard,
  type NewsMemory,
} from './order-news';

/** The cancelled orders asked for when one leaves the board: the newest first. */
const CANCELLED_READ = 50;
const NOTHING: ReadonlySet<string> = new Set();

export interface OrderNewsState {
  readonly memory: NewsMemory;
  /** « Vu » on the bar. */
  readonly seen: () => void;
  /** The bell's panel was closed. */
  readonly read: () => void;
}

/**
 * FEAT-051 (SPEC-051-04): each reading of the orders compared with the one before, once for every page
 * of the console. Kept by the device, per restaurant, so an order cancelled while the console was
 * closed is said when it opens again.
 */
export function useOrderNews(
  restaurantId: string | null,
  orders: readonly RestaurantOrderSummary[] | null,
): OrderNewsState {
  const [memory, setMemory] = useState<NewsMemory>(NO_NEWS);
  const kept = useRef<NewsMemory>(NO_NEWS);
  /** The restaurant whose memory `kept` is. */
  const loaded = useRef<string | null>(null);

  const keep = useCallback((next: NewsMemory) => {
    if (next === kept.current || !loaded.current) return;
    kept.current = next;
    setMemory(next);
    try {
      window.localStorage.setItem(newsKey(loaded.current), JSON.stringify(next));
    } catch {
      // Storage blocked: the news last until the page is reloaded.
    }
  }, []);

  useEffect(() => {
    if (!restaurantId) return undefined;
    const key = newsKey(restaurantId);
    const show = (raw: string | null) => {
      kept.current = parseNews(raw);
      setMemory(kept.current);
    };
    try {
      show(window.localStorage.getItem(key));
    } catch {
      show(null);
    }
    loaded.current = restaurantId;
    // « Vu » in another tab of this device.
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) show(event.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [restaurantId]);

  useEffect(() => {
    if (!restaurantId || !orders) return undefined;
    let current = true;
    const compare = (cancelled: ReadonlySet<string> | null) => {
      if (current) keep(readBoard(kept.current, orders, cancelled, Date.now()));
    };
    if (goneOrders(kept.current, orders).length === 0) {
      compare(NOTHING);
      return undefined;
    }
    api.restaurant.orders.list({ status: 'cancelled', limit: CANCELLED_READ }).then(
      (page) => compare(new Set(page.items.map((order) => order.id))),
      () => compare(null),
    );
    // A newer reading arrived first: it makes the same comparison itself.
    return () => {
      current = false;
    };
  }, [restaurantId, orders, keep]);

  const seen = useCallback(() => keep(markSeen(kept.current)), [keep]);
  const read = useCallback(() => keep(markRead(kept.current)), [keep]);
  return { memory, seen, read };
}
