'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { DeliveryAlert } from '@/lib/delivery-alerts';
import {
  addTeamNews,
  nameTeamNews,
  newsOfAlerts,
  newsOfPayment,
  parseTeamNews,
  readTeamNews,
  teamNewsKey,
  type TeamNews,
} from '@/lib/team-news';

export interface TeamNewsState {
  /** The latest first. */
  readonly news: readonly TeamNews[];
  /** The delivery alerts, each time they change. */
  readonly alerted: (alerts: readonly DeliveryAlert[]) => void;
  /** An event of the `admin:ops` room the alerts do not use. */
  readonly received: (event: string, payload: unknown) => void;
  /** Read: every line, or those of `keys`. */
  readonly read: (keys?: readonly string[]) => void;
}

/**
 * FEAT-051 (SPEC-051-09): the team's news, once for every page (the layout), kept by the browser and
 * shared by the person's tabs. `userId`: null when the account does not see them (finance).
 */
export function useTeamNews(userId: string | null): TeamNewsState {
  const [news, setNews] = useState<readonly TeamNews[]>([]);
  const list = useRef<readonly TeamNews[]>([]);
  const show = useCallback((next: readonly TeamNews[]) => {
    list.current = next;
    setNews(next);
  }, []);

  const change = useCallback(
    (apply: (current: readonly TeamNews[]) => readonly TeamNews[]) => {
      if (!userId) return;
      let current = list.current;
      try {
        // Another tab may have added or read some meanwhile.
        const kept = window.localStorage.getItem(teamNewsKey(userId));
        if (kept !== null) current = parseTeamNews(kept);
      } catch {
        // Storage blocked: the list lasts until the page is reloaded.
      }
      const next = apply(current);
      if (next === current) return;
      show(next);
      try {
        window.localStorage.setItem(teamNewsKey(userId), JSON.stringify(next));
      } catch {
        // The same.
      }
    },
    [userId, show],
  );

  useEffect(() => {
    if (!userId) return undefined;
    const key = teamNewsKey(userId);
    try {
      show(addTeamNews(parseTeamNews(window.localStorage.getItem(key)), [], Date.now()));
    } catch {
      show([]);
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) show(parseTeamNews(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId, show]);

  // R2: the number of a payment's order, asked once; without it the line says « Une commande ».
  const asked = useRef(new Set<string>());
  useEffect(() => {
    for (const { orderId, code } of news) {
      if (code !== null || asked.current.has(orderId)) continue;
      asked.current.add(orderId);
      api.orders.get(orderId).then(
        (order) => change((current) => nameTeamNews(current, orderId, order.code)),
        () => undefined,
      );
    }
  }, [news, change]);

  const alerted = useCallback(
    (alerts: readonly DeliveryAlert[]) =>
      change((current) => addTeamNews(current, newsOfAlerts(alerts), Date.now())),
    [change],
  );
  const received = useCallback(
    (event: string, payload: unknown) => {
      const payment = newsOfPayment(event, payload, Date.now());
      if (payment) change((current) => addTeamNews(current, [payment], Date.now()));
    },
    [change],
  );
  const read = useCallback(
    (keys?: readonly string[]) => change((current) => readTeamNews(current, keys)),
    [change],
  );
  return { news, alerted, received, read };
}
