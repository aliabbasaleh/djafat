/**
 * FEAT-027 (SPEC-027-03): what the bell says. The API sends text keys, not text: the site keeps its
 * own French words for each `type` (backend list, item 2).
 */

const TITLES: Readonly<Record<string, string>> = {
  'order.confirmed': 'Commande acceptée',
  'order.delivered': 'Commande livrée',
  'order.cancelled': 'Commande annulée',
  'order.expired': 'Commande expirée',
  'payment.failed': 'Paiement refusé',
};

/** R2: the words of a notification, by its type. */
export function notificationTitle(type: string): string {
  return TITLES[type] ?? 'Nouvelle notification';
}

/** R2: « il y a 5 min », « il y a 2 h », then the date (« 4 déc. »). */
export function timeAgo(iso: string, nowMs: number): string {
  const minutes = Math.max(1, Math.ceil((nowMs - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 24 * 60) return `il y a ${Math.floor(minutes / 60)} h`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

/** R1: nothing at 0, the number, « 99+ » above 99. */
export function unreadBadge(count: number | null): string | null {
  if (count === null || !Number.isInteger(count) || count < 1) return null;
  return count > 99 ? '99+' : String(count);
}

/** R1: the bell's accessible name. */
export function bellLabel(count: number | null): string {
  if (count === null || count < 1) return 'Notifications';
  return `Notifications, ${count} non lue${count > 1 ? 's' : ''}`;
}

/** R3: the order a notification is about. */
export function notificationOrderId(notification: {
  readonly data: Readonly<Record<string, unknown>> | null;
}): string | null {
  const id = notification.data?.['orderId'];
  return typeof id === 'string' ? id : null;
}
