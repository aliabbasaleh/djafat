import type { ShellNotice } from '@djafat/ui';
import { momentWords, type DeliveryAlert } from './delivery-alerts';

/**
 * FEAT-051 (SPEC-051-09, F-45): the team's bell — what happened lately and needs someone: an order
 * without a courier, a delivery that failed, a payment to check. The server keeps no notification
 * for the team (B-27: real time only), so the console keeps them on the computer, per person. Pure:
 * `components/useTeamNews` listens and keeps.
 */

export type TeamNewsKind = DeliveryAlert['kind'] | 'payment';

/** What the computer keeps: an order's id and number, no name and no free text. */
export interface TeamNews {
  /** One per event, however often it comes. */
  readonly key: string;
  readonly kind: TeamNewsKind;
  readonly orderId: string;
  /** « DJ-1042 »; null while it is not read. */
  readonly code: string | null;
  /** When it happened (ms). */
  readonly at: number;
  readonly read: boolean;
}

/** R3: a day, and no more than fifty. */
export const TEAM_NEWS_KEPT_MS = 24 * 60 * 60_000;
const TEAM_NEWS_MAX = 50;

/** R4: what the bell cannot know, said under its list. */
export const TEAM_NEWS_NOTE =
  'Gardées 24 h sur cet ordinateur. Un paiement à vérifier ou une livraison échouée pendant que la console était fermée n’apparaît pas ici.';

export const teamNewsKey = (userId: string) => `djafat.admin.news.${userId}`;

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** R1: the delivery alerts whose order is known (an alert not read yet comes at its next reading). */
export function newsOfAlerts(alerts: readonly DeliveryAlert[]): readonly TeamNews[] {
  return alerts.flatMap((alert): TeamNews[] =>
    alert.order
      ? [
          {
            key: alert.key,
            kind: alert.kind,
            orderId: alert.order.id,
            code: alert.order.code,
            at: alert.raisedAt,
            read: false,
          },
        ]
      : [],
  );
}

/**
 * R2: a `payment.needs_review` of the `admin:ops` room, as `domain-event-router.ts` sends it; null for
 * anything else. The server raises it when an operator announces another amount than the order's.
 */
export function newsOfPayment(event: string, payload: unknown, nowMs: number): TeamNews | null {
  if (event !== 'payment.needs_review') return null;
  const { orderId, aggregateId, occurredAt } = (payload ?? {}) as Record<string, unknown>;
  if (!isText(orderId)) return null;
  const at = isText(occurredAt) ? Date.parse(occurredAt) : NaN;
  return {
    key: `payment:${isText(aggregateId) ? aggregateId : orderId}`,
    kind: 'payment',
    orderId,
    code: null,
    at: Number.isNaN(at) ? nowMs : at,
    read: false,
  };
}

/** R3: what is new joins the list, the latest first; the same list when nothing changes. */
export function addTeamNews(
  list: readonly TeamNews[],
  arrived: readonly TeamNews[],
  nowMs: number,
): readonly TeamNews[] {
  const known = new Set(list.map((item) => item.key));
  const next = [...arrived.filter((item) => !known.has(item.key)), ...list]
    .filter((item) => nowMs - item.at < TEAM_NEWS_KEPT_MS)
    .sort((a, b) => b.at - a.at)
    .slice(0, TEAM_NEWS_MAX);
  return next.length === list.length && next.every((item, i) => item === list[i]) ? list : next;
}

/** R2: the number of an order, once it is read. */
export function nameTeamNews(
  list: readonly TeamNews[],
  orderId: string,
  code: string,
): readonly TeamNews[] {
  return list.map((item) =>
    item.orderId === orderId && item.code === null ? { ...item, code } : item,
  );
}

/** R4: read — every line (the panel was closed), or those of `keys` (seen in the alerts' list). */
export function readTeamNews(
  list: readonly TeamNews[],
  keys?: readonly string[],
): readonly TeamNews[] {
  const toRead = (item: TeamNews) => !item.read && (keys === undefined || keys.includes(item.key));
  return list.some(toRead)
    ? list.map((item) => (toRead(item) ? { ...item, read: true } : item))
    : list;
}

const LOOKS: Record<
  TeamNewsKind,
  Pick<ShellNotice, 'icon' | 'tone' | 'detail'> & { readonly what: string }
> = {
  'no-courier': {
    icon: 'motorbike',
    tone: 'warning',
    what: 'pas de livreur',
    detail: 'Prête depuis 5 minutes, sans livreur.',
  },
  failed: {
    icon: 'circle-x',
    tone: 'danger',
    what: 'livraison échouée',
    detail: 'Le livreur n’a pas pu la remettre.',
  },
  payment: {
    icon: 'banknote',
    tone: 'warning',
    what: 'paiement à vérifier',
    detail: 'L’opérateur annonce un autre montant que celui de la commande. Rien n’est crédité.',
  },
};

/** R4: the lines of the bell; pressing one opens its order. */
export function teamNotices(
  list: readonly TeamNews[],
  nowMs: number,
  open: (order: { readonly id: string; readonly code: string }) => void,
): readonly ShellNotice[] {
  return list.map((item) => {
    const { what, ...look } = LOOKS[item.kind];
    return {
      ...look,
      id: item.key,
      title: `${item.code ? `Commande ${item.code}` : 'Une commande'} : ${what}`,
      when: momentWords(item.at, nowMs),
      unread: !item.read,
      onOpen: () => open({ id: item.orderId, code: item.code ?? '' }),
    };
  });
}

/** What the computer kept; anything unreadable is forgotten. */
export function parseTeamNews(raw: string | null): readonly TeamNews[] {
  if (!raw) return [];
  try {
    const kept: unknown = JSON.parse(raw);
    if (!Array.isArray(kept)) return [];
    return (kept as unknown[]).flatMap((value): TeamNews[] => {
      const { key, kind, orderId, code, at, read } = (value ?? {}) as Record<string, unknown>;
      return isText(key) &&
        isText(kind) &&
        kind in LOOKS &&
        isText(orderId) &&
        typeof at === 'number' &&
        Number.isFinite(at)
        ? [
            {
              key,
              kind: kind as TeamNewsKind,
              orderId,
              code: isText(code) ? code : null,
              at,
              read: read === true,
            },
          ]
        : [];
    });
  } catch {
    return [];
  }
}
