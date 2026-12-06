import type { ApiHttp } from './http.js';

/**
 * FEAT-027 (SPEC-027-03 R5): the customer's in-app notifications — client bindings for the routes
 * the API already has (`apps/api/src/modules/notifications/notifications.controller.ts`). The API
 * sends text keys, not text: each application writes its own words for a `type`.
 */

export interface AppNotification {
  readonly id: string;
  /** The domain event that made it: `order.confirmed`, `order.delivered`, `order.cancelled`… */
  readonly type: string;
  readonly titleKey: string;
  readonly bodyKey: string;
  /** For an order's notification: `{ orderId }`. */
  readonly data: Readonly<Record<string, unknown>> | null;
  readonly referenceAggregate: string | null;
  readonly referenceId: string | null;
  readonly createdAt: string;
  readonly readAt: string | null;
}

export interface AppNotificationsPage {
  readonly items: readonly AppNotification[];
}

export function createNotificationsClient(http: ApiHttp) {
  return {
    /** The signed-in user's notifications, newest first. */
    list: (params: { page?: number; limit?: number } = {}) =>
      http.get<AppNotificationsPage>('/notifications', {
        query: {
          ...(params.page !== undefined ? { page: params.page } : {}),
          ...(params.limit !== undefined ? { limit: params.limit } : {}),
        },
      }),
    unreadCount: () => http.get<{ readonly unread: number }>('/notifications/unread-count'),
    markRead: (notificationId: string) =>
      http.post(`/notifications/${encodeURIComponent(notificationId)}/read`),
  };
}
