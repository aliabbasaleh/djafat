import type { AdminOrderSummary } from '@djafat/sdk';
import { isFullAdmin, type StoredAdminUser } from './auth-storage';
import { sinceWords } from './events';
import { orderTime } from './orders';

/**
 * FEAT-049: the delivery alerts of the console — an order « Prête » for 5 minutes without a courier
 * (SPEC-049-01), a delivery declared failed (SPEC-049-02) — their order, their words and what rings
 * (SPEC-049-03). Pure: `components/useDeliveryAlerts` reads, listens and draws.
 */

/** SPEC-049-01 R1: how long an order may wait for a courier (the user's choice, FEAT-049-Q01). */
export const NO_COURIER_AFTER_MS = 5 * 60_000;
/** SPEC-049-01 R3. */
export const READ_EVERY_MS = 60_000;
/** SPEC-049-01, « Erreurs et cas limites »: how many dates one reading asks for. */
export const DATES_PER_READING = 20;

/** SPEC-049-01 R6: the roles `GET /admin/orders` and the `admin:ops` room accept — not finance. */
export function seesDeliveryAlerts(user: Pick<StoredAdminUser, 'roles'> | null): boolean {
  return isFullAdmin(user) || !!user?.roles.includes('support');
}

/** A delivery declared failed, not yet « Vu »: what the browser keeps — ids and a time, no more. */
export interface FailedDelivery {
  readonly deliveryId: string;
  readonly orderId: string;
  readonly at: string;
}

/** SPEC-049-02 R3: what is read of a failed delivery's order. */
export interface FailedDetails {
  readonly order: AdminOrderSummary;
  /** The courier's reason; null when it could not be read. */
  readonly reason: string | null;
}

export interface DeliveryAlert {
  /** Unique, and the same from one reading to the next. */
  readonly key: string;
  readonly kind: 'no-courier' | 'failed';
  /** Null while a failed delivery's order is not read. */
  readonly order: AdminOrderSummary | null;
  /** No courier: ready since. Failed: declared at. (ms) */
  readonly since: number;
  /** When the alert was raised (ms): the newest first (SPEC-049-03 R2). */
  readonly raisedAt: number;
  readonly reason: string | null;
  /** Failed only: what « Vu » takes away. */
  readonly deliveryId: string | null;
}

/**
 * SPEC-049-01 R2: the ready orders whose date is still to read — placed at least 5 minutes ago (the
 * others cannot have waited that long) — the oldest first, a few per reading.
 */
export function ordersToDate(
  ready: readonly AdminOrderSummary[],
  readySince: ReadonlyMap<string, number>,
  nowMs: number,
): readonly AdminOrderSummary[] {
  return ready
    .filter(
      (order) =>
        !readySince.has(order.id) && nowMs - Date.parse(order.createdAt) >= NO_COURIER_AFTER_MS,
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(0, DATES_PER_READING);
}

/** SPEC-049-01 R1, SPEC-049-02 R2, SPEC-049-03 R2: every alert, the latest raised first. */
export function deliveryAlerts(
  input: {
    readonly ready: readonly AdminOrderSummary[];
    readonly readySince: ReadonlyMap<string, number>;
    readonly failed: readonly FailedDelivery[];
    readonly details: ReadonlyMap<string, FailedDetails>;
  },
  nowMs: number,
): readonly DeliveryAlert[] {
  const waiting = input.ready.flatMap((order): DeliveryAlert[] => {
    const since = input.readySince.get(order.id);
    if (since === undefined || nowMs - since < NO_COURIER_AFTER_MS) return [];
    return [
      {
        key: `no-courier:${order.id}`,
        kind: 'no-courier',
        order,
        since,
        raisedAt: since + NO_COURIER_AFTER_MS,
        reason: null,
        deliveryId: null,
      },
    ];
  });
  const failed = input.failed.map((delivery): DeliveryAlert => {
    const details = input.details.get(delivery.deliveryId);
    const at = Date.parse(delivery.at);
    return {
      key: `failed:${delivery.deliveryId}`,
      kind: 'failed',
      order: details?.order ?? null,
      since: at,
      raisedAt: at,
      reason: details?.reason ?? null,
      deliveryId: delivery.deliveryId,
    };
  });
  return [...waiting, ...failed].sort(
    (a, b) => b.raisedAt - a.raisedAt || a.key.localeCompare(b.key),
  );
}

/** « Commande DJ-1042 », or « Une commande » while its number is not read. */
export function alertOrder(alert: DeliveryAlert): string {
  return alert.order ? `Commande ${alert.order.code}` : 'Une commande';
}

/** SPEC-049-03 R2: « Commande DJ-1042 : pas de livreur depuis 7 min ». */
export function alertSentence(alert: DeliveryAlert, nowMs: number): string {
  return alert.kind === 'failed'
    ? `${alertOrder(alert)} : livraison échouée`
    : `${alertOrder(alert)} : pas de livreur ${sinceWords(new Date(alert.since).toISOString(), nowMs)}`;
}

/** SPEC-049-03, « UI »: what is read out once when it is raised — without the minutes, which move. */
export function alertAnnouncement(alert: DeliveryAlert): string {
  return `${alertOrder(alert)} : ${alert.kind === 'failed' ? 'livraison échouée' : 'pas de livreur'}`;
}

/** « à 14:05 » today in N'Djamena, else « le 11 déc., 17:56 ». */
export function momentWords(at: number, nowMs: number): string {
  const time = orderTime(new Date(at).toISOString(), nowMs);
  return time.includes(',') ? `le ${time}` : `à ${time}`;
}

/** SPEC-049-03 R3: « depuis 7 min » for a wait, « à 14:05 » or « le 11 déc., 17:56 » for a failure. */
export function alertWhen(alert: DeliveryAlert, nowMs: number): string {
  return alert.kind === 'no-courier'
    ? sinceWords(new Date(alert.since).toISOString(), nowMs)
    : momentWords(alert.since, nowMs);
}

/** SPEC-049-03 R2: the bar's words; null without an alert (no bar). */
export function barWords(
  alerts: readonly DeliveryAlert[],
  nowMs: number,
): { readonly count: string | null; readonly latest: string } | null {
  const latest = alerts[0];
  if (!latest) return null;
  return {
    count: alerts.length > 1 ? `${alerts.length} livraisons à traiter` : null,
    latest: alertSentence(latest, nowMs),
  };
}

/** SPEC-049-03 R5: the alerts not known yet; none at the first reading (`known` null). */
export function newAlerts(
  known: ReadonlySet<string> | null,
  alerts: readonly DeliveryAlert[],
): readonly DeliveryAlert[] {
  return known === null ? [] : alerts.filter((alert) => !known.has(alert.key));
}

// ── The failed deliveries a person has not seen (SPEC-049-02 R2, R4, R5) ────────────────────────────

const KEEP_FAILED = 100;
const KEEP_SEEN = 200;

export interface FailedList {
  /** The latest first. */
  readonly waiting: readonly FailedDelivery[];
  /** The deliveries already « Vu »: the same event received again does not bring them back. */
  readonly seen: readonly string[];
}
export const NO_FAILED: FailedList = { waiting: [], seen: [] };

export const failedKey = (userId: string) => `djafat.admin.failed-deliveries.${userId}`;

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** What the browser kept, or an empty list for anything unreadable. */
export function readFailed(raw: string | null): FailedList {
  if (!raw) return NO_FAILED;
  try {
    const kept = JSON.parse(raw) as { waiting?: unknown; seen?: unknown } | null;
    const waiting = Array.isArray(kept?.waiting) ? (kept.waiting as unknown[]) : [];
    const seen = Array.isArray(kept?.seen) ? (kept.seen as unknown[]) : [];
    return {
      waiting: waiting.flatMap((item): FailedDelivery[] => {
        const { deliveryId, orderId, at } = (item ?? {}) as Record<string, unknown>;
        return isText(deliveryId) && isText(orderId) && isText(at) && !Number.isNaN(Date.parse(at))
          ? [{ deliveryId, orderId, at }]
          : [];
      }),
      seen: seen.filter(isText),
    };
  } catch {
    return NO_FAILED;
  }
}

/** A `delivery.failed` of the room, as `domain-event-router.ts` sends it; null for anything else. */
export function failedFrom(event: string, payload: unknown): FailedDelivery | null {
  if (event !== 'delivery.failed') return null;
  const { deliveryId, orderId, occurredAt } = (payload ?? {}) as Record<string, unknown>;
  if (!isText(deliveryId) || !isText(orderId)) return null;
  const at = isText(occurredAt) && !Number.isNaN(Date.parse(occurredAt)) ? occurredAt : null;
  return { deliveryId, orderId, at: at ?? new Date().toISOString() };
}

/** R2: one alert per delivery, however many times the event comes. */
export function addFailed(list: FailedList, delivery: FailedDelivery): FailedList {
  const known =
    list.seen.includes(delivery.deliveryId) ||
    list.waiting.some((item) => item.deliveryId === delivery.deliveryId);
  if (known) return list;
  return {
    ...list,
    waiting: [delivery, ...list.waiting]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, KEEP_FAILED),
  };
}

/** R5: « Vu ». */
export function markSeen(list: FailedList, deliveryId: string): FailedList {
  return {
    waiting: list.waiting.filter((item) => item.deliveryId !== deliveryId),
    seen: [deliveryId, ...list.seen.filter((id) => id !== deliveryId)].slice(0, KEEP_SEEN),
  };
}
