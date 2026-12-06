import { describe, expect, it } from 'vitest';
import {
  bellLabel,
  notificationOrderId,
  notificationTitle,
  timeAgo,
  unreadBadge,
} from './site-notifications';

const NOW = new Date(2026, 11, 5, 18, 0).getTime();
const before = (ms: number) => new Date(NOW - ms).toISOString();

describe('site-notifications — la cloche du site (FEAT-027)', () => {
  it('SPEC-027-03-SC05 — les cinq textes, et l’inconnu', () => {
    expect(notificationTitle('order.confirmed')).toBe('Commande acceptée');
    expect(notificationTitle('order.delivered')).toBe('Commande livrée');
    expect(notificationTitle('order.cancelled')).toBe('Commande annulée');
    expect(notificationTitle('order.expired')).toBe('Commande expirée');
    expect(notificationTitle('payment.failed')).toBe('Paiement refusé');
    expect(notificationTitle('something.new')).toBe('Nouvelle notification');
  });

  it('SPEC-027-03-SC05 — les heures : minutes, heures, puis la date', () => {
    expect(timeAgo(before(30_000), NOW)).toBe('il y a 1 min');
    expect(timeAgo(before(59 * 60_000), NOW)).toBe('il y a 59 min');
    expect(timeAgo(before(3 * 3_600_000 + 20 * 60_000), NOW)).toBe('il y a 3 h');
    expect(timeAgo(before(2 * 86_400_000), NOW)).toBe('3 déc.');
  });

  it('SPEC-027-03-SC01 — le nombre de la cloche et son nom', () => {
    expect(unreadBadge(0)).toBeNull();
    expect(unreadBadge(5)).toBe('5');
    expect(unreadBadge(120)).toBe('99+');
    expect(bellLabel(5)).toBe('Notifications, 5 non lues');
    expect(bellLabel(1)).toBe('Notifications, 1 non lue');
    expect(bellLabel(0)).toBe('Notifications');
    expect(bellLabel(null)).toBe('Notifications');
  });

  it('SPEC-027-03 R3 — la commande d’une notification', () => {
    expect(notificationOrderId({ data: { orderId: 'o1' } })).toBe('o1');
    expect(notificationOrderId({ data: null })).toBeNull();
    expect(notificationOrderId({ data: { orderId: 42 } })).toBeNull();
  });
});
