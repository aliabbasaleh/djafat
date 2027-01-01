'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AdminOrderSummary } from '@djafat/sdk';
import {
  chooseSound,
  playAlert,
  primeOnGesture,
  primeSound,
  soundChosen,
  soundReady,
  subscribeSound,
} from '@/lib/alert-sound';
import { api } from '@/lib/api';
import {
  NO_FAILED,
  READ_EVERY_MS,
  addFailed,
  alertAnnouncement,
  deliveryAlerts,
  failedFrom,
  failedKey,
  markSeen,
  newAlerts,
  ordersToDate,
  readFailed,
  type DeliveryAlert,
  type FailedDetails,
  type FailedList,
} from '@/lib/delivery-alerts';
import { readAllPages } from '@/lib/paging';
import { listenToRoom } from '@/lib/realtime';

export interface DeliveryAlerts {
  /** The latest raised first. */
  readonly alerts: readonly DeliveryAlert[];
  /** The time the durations are counted from. */
  readonly now: number;
  /** What a screen reader says once for a new alert. */
  readonly announcement: string;
  readonly soundOn: boolean;
  readonly toggleSound: () => void;
  readonly seen: (deliveryId: string) => void;
  readonly refresh: () => void;
}

const stored = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

/**
 * FEAT-049: the console's delivery alerts, once for every page (the layout). `userId`: the person
 * signed in, or null when the account does not see them (finance) — nothing is then read nor
 * listened to (SPEC-049-01 R6). `onOther`: the room's other events (FEAT-051, the team's bell), so
 * that one connection serves both.
 */
export function useDeliveryAlerts(
  userId: string | null,
  onOther?: (event: string, payload: unknown) => void,
): DeliveryAlerts {
  const [ready, setReady] = useState<readonly AdminOrderSummary[]>([]);
  const [readySince, setReadySince] = useState<ReadonlyMap<string, number>>(new Map());
  const [failed, setFailed] = useState<FailedList>(NO_FAILED);
  const [details, setDetails] = useState<ReadonlyMap<string, FailedDetails>>(new Map());
  const [now, setNow] = useState(() => Date.now());
  // The first reading ended, well or not: what comes after it rings (SPEC-049-03 R5).
  const [opened, setOpened] = useState(false);

  // SPEC-049-02 R4, R5: this person's list, kept by the browser and shared by their tabs.
  const list = useRef(NO_FAILED);
  const show = useCallback((next: FailedList) => {
    list.current = next;
    setFailed(next);
  }, []);
  const change = useCallback(
    (apply: (current: FailedList) => FailedList) => {
      if (!userId) return;
      const kept = stored(failedKey(userId));
      const next = apply(kept === null ? list.current : readFailed(kept));
      show(next);
      try {
        window.localStorage.setItem(failedKey(userId), JSON.stringify(next));
      } catch {
        // Storage blocked: the list lasts until the page is reloaded.
      }
    },
    [userId, show],
  );
  useEffect(() => {
    if (!userId) return undefined;
    const key = failedKey(userId);
    show(readFailed(stored(key)));
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) show(readFailed(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [userId, show]);

  // SPEC-049-01 R2 to R5: the ready orders, then the dates not known yet. An error changes nothing.
  const since = useRef(readySince);
  since.current = readySince;
  const reading = useRef(false);
  const read = useCallback(async () => {
    if (!userId || reading.current) return;
    reading.current = true;
    try {
      const pages = await readAllPages((page) =>
        api.admin.orders.list({ status: 'ready', page, limit: 50 }),
      );
      // The list moves while it is read: an order may come twice, on two pages.
      const orders = [...new Map(pages.map((order) => [order.id, order])).values()];
      const at = Date.now();
      const dates = await Promise.all(
        ordersToDate(orders, since.current, at).map((order) =>
          api.orders.get(order.id).then(
            // Accepted meanwhile: its date is no longer that of « Prête ».
            (read) =>
              read.status === 'ready' ? ([order.id, Date.parse(read.updatedAt)] as const) : null,
            () => null,
          ),
        ),
      );
      const still = new Set(orders.map((order) => order.id));
      setReadySince(
        new Map([
          ...[...since.current].filter(([id]) => still.has(id)),
          ...dates.filter((date) => date !== null),
        ]),
      );
      setReady(orders);
    } catch {
      // R5: what was known stays; the next reading tries again.
    } finally {
      reading.current = false;
      setNow(Date.now());
      setOpened(true);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    void read();
    const timer = setInterval(() => void read(), READ_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void read();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, read]);

  // SPEC-049-02 R1, R2: the failures, live.
  const other = useRef(onOther);
  other.current = onOther;
  useEffect(() => {
    if (!userId) return undefined;
    return listenToRoom('admin:ops', (event, payload) => {
      const delivery = failedFrom(event, payload);
      if (!delivery) {
        other.current?.(event, payload);
        return;
      }
      setNow(Date.now());
      change((current) => addFailed(current, delivery));
    });
  }, [userId, change]);

  // R3: the order and the reason of each failure, asked again at each reading until they are read.
  const asked = useRef(new Set<string>());
  useEffect(() => {
    for (const { deliveryId, orderId } of failed.waiting) {
      if (details.has(deliveryId) || asked.current.has(deliveryId)) continue;
      asked.current.add(deliveryId);
      void Promise.all([
        api.orders.get(orderId),
        api.admin.deliveries.get(deliveryId).then(
          (delivery) => delivery.failedReason?.trim() || null,
          () => null,
        ),
      ])
        .then(([order, reason]) =>
          setDetails((current) => new Map(current).set(deliveryId, { order, reason })),
        )
        .catch(() => undefined)
        .finally(() => asked.current.delete(deliveryId));
    }
  }, [failed, details, now]);

  const alerts = useMemo(
    () => deliveryAlerts({ ready, readySince, failed: failed.waiting, details }, now),
    [ready, readySince, failed, details, now],
  );

  // SPEC-049-03 R6: chosen on this computer, and allowed by the browser after a first gesture.
  const [chosen, setChosen] = useState(true);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    setChosen(soundChosen());
    setAllowed(soundReady());
    return subscribeSound(() => setAllowed(soundReady()));
  }, []);
  useEffect(
    () => (userId && chosen && !allowed ? primeOnGesture(window) : undefined),
    [userId, chosen, allowed],
  );
  const soundOn = chosen && allowed;
  const toggleSound = useCallback(() => {
    const on = !(soundChosen() && soundReady());
    if (on) primeSound();
    chooseSound(on);
    setChosen(on);
  }, []);

  // R5: one sound for what is new, none for what was there when the console opened.
  const known = useRef<ReadonlySet<string> | null>(null);
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (!opened) return;
    const arrived = newAlerts(known.current, alerts);
    known.current = new Set([...(known.current ?? []), ...alerts.map((alert) => alert.key)]);
    if (arrived.length === 0) return;
    if (soundOn) playAlert();
    setAnnouncement(arrived.map(alertAnnouncement).join('. '));
  }, [opened, alerts, soundOn]);

  const seen = useCallback(
    (deliveryId: string) => change((current) => markSeen(current, deliveryId)),
    [change],
  );
  const refresh = useCallback(() => void read(), [read]);

  return { alerts, now, announcement, soundOn, toggleSound, seen, refresh };
}
