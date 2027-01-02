import type { MoneyJson, Role } from '@djafat/types';
import type { ApiHttp } from './http.js';
import type { Order, OrderStatus } from './orders.js';
import type { CourierPayout } from './payouts.js';
import { createApplicationsAdminClient, type MobileMoney } from './applications.js';
import { createCategoryTypesAdminClient } from './category-types.js';
import { createAdminSettingsClient } from './admin-settings.js';
import type { CourierCashStatus } from './courier-cash.js';

/**
 * Bloc 9 — admin operations client bindings (docs/30). Every route here is
 * `admin/*` on the API side; only an authenticated admin/super_admin/
 * support/finance actor can reach any of it (enforced server-side, this
 * client adds no authorization logic of its own).
 */

export interface AdminUserSummary {
  readonly id: string;
  readonly phone: string;
  readonly fullName: string | null;
  readonly status: string;
  readonly createdAt: string;
}

export interface UserRoleGrant {
  readonly role: Role;
  readonly scopeRestaurantId: string | null;
}

export interface RoleHistoryEntry {
  readonly id: string;
  readonly actorUserId: string | null;
  readonly action: string;
  readonly before: unknown;
  readonly after: unknown;
  readonly metadata: unknown;
  readonly createdAt: string;
}

export interface AdminUserDetail extends AdminUserSummary {
  readonly roles: readonly UserRoleGrant[];
  readonly history: readonly RoleHistoryEntry[];
}

export interface Paginated<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly limit: number;
  readonly total: number;
}

export interface AdminRestaurantSummary {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly status: string;
  readonly ownerUserId: string | null;
}

export interface AdminCourierSummary {
  readonly userId: string;
  readonly status: string;
  readonly activeDeliveryId: string | null;
  readonly lastLocationAt: string | null;
}

export interface AdminOrderSummary {
  readonly id: string;
  readonly code: string;
  readonly status: string;
  readonly restaurantId: string;
  readonly customerId: string;
  readonly total: MoneyJson;
  readonly createdAt: string;
}

/** The address of an order, frozen when it was placed (`docs/40` §1.1). */
export interface OrderDropoff {
  readonly label: string | null;
  readonly city: string | null;
  readonly quartier: string | null;
  readonly street: string | null;
  readonly landmark: string | null;
  readonly instructions: string | null;
  readonly recipientPhone: string | null;
  readonly doorHint: string | null;
  readonly geocodeStatus: string;
}

/** A line of an order's history; `fromStatus === toStatus` is an event, not a step (`docs/40` §1.1). */
export interface OrderHistoryEntry {
  readonly fromStatus: OrderStatus | null;
  readonly toStatus: OrderStatus;
  readonly actorRole: string | null;
  readonly reason: string | null;
  readonly at: string;
}

/** FEAT-050: an order as the team reads it (`GET /admin/orders/:id`, contract `docs/40` §1.1, B-22). */
export interface AdminOrderDetail extends Order {
  readonly dropoff: OrderDropoff;
  /** The oldest first. */
  readonly history: readonly OrderHistoryEntry[];
}

/** FEAT-050: a payment of an order, for the team (`GET /admin/payments`, `docs/40` §1.2, B-22). */
export interface AdminPayment {
  readonly id: string;
  readonly orderId: string;
  readonly status: string;
  readonly providerCode: string;
  readonly methodCode: string;
  readonly amount: MoneyJson;
  readonly attemptNo: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly refunds: ReadonlyArray<{
    readonly id: string;
    readonly status: string;
    readonly amount: MoneyJson;
    readonly reason: string;
    readonly createdAt: string;
  }>;
  /** Absent for support. */
  readonly providerRef?: string | null;
}

/** FEAT-049 (SPEC-049-02 R3): what the console reads of a delivery (`GET /deliveries/:id`). */
export interface AdminDelivery {
  readonly id: string;
  readonly orderId: string;
  readonly status: string;
  readonly failedAt: string | null;
  /** The courier's own words (1 to 500 characters). */
  readonly failedReason: string | null;
}

export interface OwnerBalance {
  readonly currency: string;
  readonly pending: MoneyJson;
  readonly available: MoneyJson;
}

export interface GlobalAccountBalance {
  readonly code: string;
  readonly currency: string;
  readonly balance: MoneyJson;
}

export interface FinanceBalances {
  readonly restaurantTotals: ReadonlyArray<{
    currency: string;
    totalPending: MoneyJson;
    totalAvailable: MoneyJson;
  }>;
  readonly courierTotals: ReadonlyArray<{
    currency: string;
    totalPending: MoneyJson;
    totalAvailable: MoneyJson;
  }>;
  readonly globalAccounts: readonly GlobalAccountBalance[];
}

export interface Settlement {
  readonly id: string;
  readonly providerCode: string;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly gross: MoneyJson;
  readonly fees: MoneyJson;
  readonly net: MoneyJson;
  readonly status: string;
  readonly reconciliationNotes: string | null;
}

/** FEAT-051 (SPEC-051-08, F-35): what an operator's statement says it paid DJAFAT for a period. */
export interface RecordSettlementInput {
  readonly providerCode: string;
  /** ISO in UTC (`…Z`): the server refuses an offset. */
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly currency: string;
  /** Minor units, digits only; the net must be the gross less the fees. */
  readonly grossMinor: string;
  readonly feesMinor: string;
  readonly netMinor: string;
  readonly providerReference?: string;
  /** What DJAFAT expected: when it is not the net, the statement is marked `discrepancy`. */
  readonly expectedNetMinor?: string;
}

/** FEAT-011: an order taken on the phone for a customer who called DJAFAT. */
export interface PhoneOrderInput {
  readonly customerPhone: string;
  readonly customerName?: string;
  readonly items: ReadonlyArray<{
    readonly productId: string;
    readonly quantity: number;
    readonly selectedOptionIds?: readonly string[];
  }>;
  readonly address: {
    readonly quartier: string;
    readonly landmark: string;
    readonly street?: string;
    readonly instructions?: string;
    readonly coordinates?: { readonly lat: number; readonly lng: number };
  };
  /** FEAT-012: cash on delivery (default), or Airtel/Tigo paid now to DJAFAT's number. */
  readonly payment?:
    | { readonly method: 'on_delivery' }
    | {
        readonly method: 'wallet';
        readonly providerCode: string;
        readonly transactionRef?: string;
      };
}

export type PhoneTransferOutcome = 'paid' | 'pending' | 'amount_mismatch';

/** PAY-04: a refund operations still have to send or finish (`GET /admin/refunds`). */
export interface OpenRefund {
  readonly id: string;
  readonly paymentId: string;
  readonly amount: MoneyJson;
  readonly reason: string;
  readonly status: 'pending' | 'failed';
  readonly orderId: string;
  readonly orderCode: string | null;
  readonly providerCode: string;
  /** The number the customer paid from, when the payment recorded it. */
  readonly payerPhone: string | null;
  readonly automatic: boolean;
  readonly lastError: string | null;
  readonly createdAt: string;
}

/** FEAT-022 (SPEC-022-09 R4): a neighbourhood as the admin console lists it. */
export interface AdminNeighbourhood {
  readonly id: string;
  readonly name: string;
  readonly active: boolean;
  readonly fromReferenceData: boolean;
}

/** SPEC-022-09 R3: a name typed under « Autre », not yet in the list. */
export interface TypedNeighbourhood {
  readonly name: string;
  readonly couriers: number;
  readonly restaurants: number;
}

/** FEAT-034 (SPEC-034-04): one event the outbox gave up on. */
export interface StuckEvent {
  readonly id: string;
  /** What it is about: `order`, `payment`, `delivery`… */
  readonly aggregate: string;
  readonly aggregateId: string;
  /** `order.placed`, `payment.succeeded`… */
  readonly eventType: string;
  readonly attempts: number;
  readonly lastError: string | null;
  readonly createdAt: string;
  readonly nextAttemptAt: string;
}

export interface StuckEvents {
  readonly rows: readonly StuckEvent[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
}

/**
 * FEAT-009 / FEAT-035 (SPEC-035-01): a transfer received on DJAFAT's merchant phone, as
 * `GET /payments/mobile-money/receipts` lists it (`unmatched` ones, newest first, 200 at most).
 */
export interface MobileMoneyReceipt {
  readonly id: string;
  readonly providerCode: string;
  readonly transactionRef: string;
  readonly amount: MoneyJson;
  readonly senderPhone: string;
  readonly receivedAt: string;
  readonly status: string;
  readonly paymentId: string | null;
}

/** `POST /payments/mobile-money/receipts` (`RecordReceiptSchema`, strict). */
export interface RecordReceiptInput {
  readonly providerCode: string;
  readonly transactionRef: string;
  readonly amount: MoneyJson;
  readonly senderPhone: string;
  /** ISO 8601, with its offset. */
  readonly receivedAt: string;
}

/** `matchedPaymentId`: the payment this transfer settled at once, when exactly one fitted. */
export interface RecordReceiptResult {
  readonly receipt: MobileMoneyReceipt;
  readonly matchedPaymentId: string | null;
}

/** FEAT-010 (SPEC-010-02) / SPEC-035-02: what the courier still holds after the remittance. */
export interface RemitResult {
  readonly receiptId: string;
  readonly cashHeld: MoneyJson;
}

/**
 * FEAT-016 / FEAT-036 (SPEC-036-01): a merchant phone that forwards the operator's SMS, as
 * `GET /admin/sms-gateways` lists it. `silent`: nothing received for 5 minutes, or never.
 */
export interface SmsGateway {
  readonly id: string;
  readonly providerCode: string;
  readonly label: string;
  readonly active: boolean;
  readonly lastSeenAt: string | null;
  readonly silent: boolean;
}

/** `POST /admin/sms-gateways`: the phone, and its secret — given once, never readable again. */
export interface RegisteredSmsGateway {
  readonly id: string;
  readonly providerCode: string;
  readonly label: string;
  readonly secret: string;
}

/** Why the server put an SMS aside instead of guessing (FEAT-016). */
export type SmsAsideReason = 'quarantined' | 'unknown_sender' | 'no_template';

/** FEAT-036 (SPEC-036-02): an SMS put aside, `GET /admin/sms-gateways/review` (100 at most, newest first). */
export interface SmsAside {
  readonly id: string;
  readonly deviceId: string;
  readonly sender: string;
  readonly body: string;
  readonly receivedAt: string;
  /** One of `SmsAsideReason` today; a string, so a reason added later on the server still reads. */
  readonly outcome: string;
}

export function createAdminClient(http: ApiHttp) {
  return {
    /** FEAT-022: « Demandes à vérifier » (SPEC-022-07). */
    applications: createApplicationsAdminClient(http),
    /** FEAT-052 (SPEC-052-01 R6): « Catégories ». */
    categoryTypes: createCategoryTypesAdminClient(http),
    /** FEAT-022 (SPEC-022-09 R3, R4): N'Djamena's neighbourhoods — never deleted. */
    neighbourhoods: {
      list: () =>
        http.get<{ neighbourhoods: readonly AdminNeighbourhood[] }>('/admin/neighbourhoods'),
      typed: () =>
        http.get<{ names: readonly TypedNeighbourhood[] }>('/admin/neighbourhoods/typed'),
      /** 409 `NEIGHBOURHOOD_EXISTS` for a name an active one already has (accents and case aside). */
      create: (name: string) =>
        http.post<AdminNeighbourhood>('/admin/neighbourhoods', { body: { name } }),
      update: (id: string, patch: { name?: string; active?: boolean }) =>
        http.patch<AdminNeighbourhood>(`/admin/neighbourhoods/${encodeURIComponent(id)}`, {
          body: patch,
        }),
    },
    users: {
      search: (params: { search?: string; page?: number; limit?: number } = {}) =>
        http.get<Paginated<AdminUserSummary>>('/admin/users', { query: { ...params } }),
      get: (userId: string) =>
        http.get<AdminUserDetail>(`/admin/users/${encodeURIComponent(userId)}`),
      grantRole: (userId: string, role: Role, scopeRestaurantId?: string) =>
        http.post<{ roles: UserRoleGrant[] }>(`/admin/users/${encodeURIComponent(userId)}/roles`, {
          body: scopeRestaurantId ? { role, scopeRestaurantId } : { role },
        }),
      revokeRole: (userId: string, role: Role, scopeRestaurantId?: string) =>
        http.delete<{ roles: UserRoleGrant[] }>(
          `/admin/users/${encodeURIComponent(userId)}/roles/${encodeURIComponent(role)}`,
          { query: scopeRestaurantId ? { scopeRestaurantId } : {} },
        ),
      suspend: (userId: string, reason: string) =>
        http.post(`/admin/users/${encodeURIComponent(userId)}/suspend`, { body: { reason } }),
      block: (userId: string, reason: string) =>
        http.post(`/admin/users/${encodeURIComponent(userId)}/block`, { body: { reason } }),
      reactivate: (userId: string, reason: string) =>
        http.post(`/admin/users/${encodeURIComponent(userId)}/reactivate`, { body: { reason } }),
    },
    restaurants: {
      list: (params: { search?: string; status?: string; page?: number; limit?: number } = {}) =>
        http.get<Paginated<AdminRestaurantSummary>>('/admin/restaurants', { query: { ...params } }),
      balance: (restaurantId: string) =>
        http.get<OwnerBalance[]>(`/admin/restaurants/${encodeURIComponent(restaurantId)}/balance`),
    },
    couriers: {
      list: (params: { status?: string; page?: number; limit?: number } = {}) =>
        http.get<Paginated<AdminCourierSummary>>('/admin/couriers', { query: { ...params } }),
      balance: (userId: string) =>
        http.get<OwnerBalance[]>(`/admin/couriers/${encodeURIComponent(userId)}/balance`),
      suspend: (userId: string) =>
        http.post(`/admin/couriers/${encodeURIComponent(userId)}/suspend`),
      reinstate: (userId: string) =>
        http.post(`/admin/couriers/${encodeURIComponent(userId)}/reinstate`),
      /** SPEC-035-03: the cash a courier holds, the ceiling, blocked or not (FEAT-010's route). */
      cash: (userId: string) =>
        http.get<CourierCashStatus>(`/deliveries/couriers/${encodeURIComponent(userId)}/cash`),
    },
    deliveries: {
      /** FEAT-049: staff may read any delivery (`deliveries:read`). */
      get: (deliveryId: string) =>
        http.get<AdminDelivery>(`/deliveries/${encodeURIComponent(deliveryId)}`),
    },
    orders: {
      list: (
        params: { status?: string; restaurantId?: string; page?: number; limit?: number } = {},
      ) => http.get<Paginated<AdminOrderSummary>>('/admin/orders', { query: { ...params } }),
      /** FEAT-050: the order with its address and history. 404 while the server has no such route (B-22). */
      get: (orderId: string) =>
        http.get<AdminOrderDetail>(`/admin/orders/${encodeURIComponent(orderId)}`),
      /**
       * ORD-01: staff cancel an order (awaiting payment, or up to
       * `courier_assigned`); the delivery
       * stops and a paid order is refunded (PAY-04). Needs a recent MFA
       * step-up (428 `STEP_UP_REQUIRED` otherwise).
       */
      cancel: (orderId: string, reason: string) =>
        http.post(`/admin/orders/${encodeURIComponent(orderId)}/cancel`, { body: { reason } }),
    },
    payments: {
      /** FEAT-050: an order's payments, the latest first. 404 while the server has no such route (B-22). */
      ofOrder: (orderId: string) =>
        http.get<{ items: readonly AdminPayment[] }>('/admin/payments', { query: { orderId } }),
    },
    refunds: {
      /** PAY-04: refunds still to send by hand or that the provider refused, oldest first. */
      listOpen: () => http.get<ReadonlyArray<OpenRefund>>('/admin/refunds'),
      /** PAY-04: the money was sent back by hand; `providerRef` is the transfer reference. Step-up. */
      complete: (refundId: string, providerRef: string) =>
        http.post<{ id: string; status: string }>(
          `/admin/refunds/${encodeURIComponent(refundId)}/complete`,
          { body: { providerRef } },
        ),
    },
    payouts: {
      /**
       * FEAT-014: courier payouts (to send: `status: 'requested'`), with the
       * courier's number; FEAT-022 (SPEC-022-07 R6): `mobileMoney` is the
       * number DJAFAT approved, the one to send to — `null` for a courier
       * created by the team (then `phone`, as before).
       */
      list: (status?: string) =>
        http.get<
          ReadonlyArray<
            CourierPayout & {
              readonly courier: {
                id: string;
                name: string | null;
                phone: string | null;
                mobileMoney: MobileMoney | null;
              };
            }
          >
        >('/admin/payouts', { query: status ? { status } : {} }),
      prepareWeekly: () => http.post<{ created: number }>('/admin/payouts/weekly'),
      markSent: (id: string, input: { transactionRef: string; airtelFeeMinor: number }) =>
        http.post<CourierPayout>(`/admin/payouts/${encodeURIComponent(id)}/sent`, { body: input }),
    },
    phoneOrders: {
      place: (idempotencyKey: string, input: PhoneOrderInput) =>
        http.post<{
          status: 'created' | 'replayed';
          customer: { id: string; isNew: boolean };
          order: Order;
          payment: { method: 'on_delivery' | 'wallet'; instructions: string | null };
          transfer?: PhoneTransferOutcome;
          /** The code the caller gives the courier at the door (FEAT-012). */
          deliveryCode: string;
        }>('/admin/phone-orders', { body: input, idempotencyKey }),
      confirmTransfer: (orderId: string, transactionRef: string) =>
        http.post<{ transfer: PhoneTransferOutcome; order: Order }>(
          `/admin/phone-orders/${encodeURIComponent(orderId)}/transfer`,
          { body: { transactionRef } },
        ),
    },
    /**
     * FEAT-034 (SPEC-034-04): the events the system could not send after several tries
     * (`status: failed` in the outbox), oldest first — read only, admins (the owner's route).
     */
    outbox: {
      stuck: (params: { page?: number; limit?: number } = {}) =>
        http.get<StuckEvents>('/admin/outbox/stuck', { query: { ...params } }),
    },
    finance: {
      balances: () => http.get<FinanceBalances>('/admin/finance/balances'),
      settlements: () => http.get<Settlement[]>('/admin/settlements'),
      /** FEAT-051 (F-35): admins and finance, after the second factor (428 until then). */
      recordSettlement: (idempotencyKey: string, input: RecordSettlementInput) =>
        http.post<{ readonly status: 'created' | 'replayed'; readonly settlement: Settlement }>(
          '/admin/settlements',
          { body: input, idempotencyKey },
        ),
    },
    /**
     * FEAT-016 / FEAT-036: the merchant phones that forward the operator's SMS, adding one (its
     * secret comes back once), and the SMS the server put aside. Admins and finance.
     */
    smsGateways: {
      list: () => http.get<readonly SmsGateway[]>('/admin/sms-gateways'),
      register: (input: { readonly providerCode: string; readonly label: string }) =>
        http.post<RegisteredSmsGateway>('/admin/sms-gateways', { body: input }),
      review: () => http.get<readonly SmsAside[]>('/admin/sms-gateways/review'),
    },
    /**
     * FEAT-009 / FEAT-010 / FEAT-035 (SPEC-035-01, SPEC-035-02): transfers received on DJAFAT's
     * merchant phone — the unused ones, recording one (matched at once when one payment fits), and
     * marking one as a courier's cash remittance. Staff roles; the server decides each right.
     */
    receipts: {
      list: () =>
        http.get<{ readonly receipts: readonly MobileMoneyReceipt[] }>(
          '/payments/mobile-money/receipts',
        ),
      record: (input: RecordReceiptInput) =>
        http.post<RecordReceiptResult>('/payments/mobile-money/receipts', { body: input }),
      remit: (receiptId: string, courierId: string) =>
        http.post<RemitResult>(
          `/payments/mobile-money/receipts/${encodeURIComponent(receiptId)}/remit`,
          { body: { courierId } },
        ),
    },
    /** FEAT-030 (SPEC-030-03): « Paramètres » — routes proposed to the owner, not on the server yet. */
    settings: createAdminSettingsClient(http),
  };
}

export type AdminClient = ReturnType<typeof createAdminClient>;
