import type { PaymentMethodOption } from '@djafat/sdk';

/**
 * FEAT-045 (SPEC-045-02 R7, FEAT-045-Q16): what this browser remembers of the mobile money payments
 * it started, per order — to cancel them before paying another way (R3), and to show the one still
 * waiting again on the order's page after a reload (R8). Best effort: a browser that refuses or
 * garbles the storage simply remembers nothing. No amount, no instruction, no secret: the payment's
 * number, its operator, its key and what was sent to create it — the server replays a payment only
 * for the same key AND the same request.
 */

export const PAYMENTS_KEY = 'djafat.payments';
/** Only the most recent orders are kept. */
export const MAX_ORDERS = 20;

/** What `POST /payments` was sent (`api.payments.create`'s second argument). */
export interface PaymentRequest {
  readonly orderId: string;
  readonly providerCode: string;
  readonly methodCode: string;
  readonly payerPhone?: string;
}

export interface RememberedPayment {
  readonly id: string;
  readonly providerCode: string;
  /** The `Idempotency-Key` it was created with. */
  readonly key: string;
  readonly request: PaymentRequest;
  /** « J'ai payé » was answered « en attente » or « montant différent »: the money was sent (R1). */
  readonly claimed?: boolean;
  /**
   * FEAT-045-Q34: answered « montant différent » — the other tabs and a reload say so too
   * (SPEC-028-02 R5: the support), never « Vérification en cours… ».
   */
  readonly mismatch?: boolean;
  /**
   * FEAT-045-Q35: when that answer came (ms, this browser's clock) — the latest answer is the
   * order's, whatever the payments' order (a payment shown again moves to the end of the list).
   */
  readonly answeredAt?: number;
}

/** How « J'ai payé » was answered when the money was sent (`TransferClaimOutcome` but « payé »). */
export type ClaimOutcome = 'pending' | 'amount_mismatch';

/** What a screen keeps of a payment it started (R7): the answer to « J'ai payé » is the memory's. */
export type StartedPayment = Omit<RememberedPayment, 'claimed' | 'mismatch' | 'answeredAt'>;

export interface OrderPayments {
  /** How many times « Payer autrement » was done for this order in this browser (R5). */
  readonly changes: number;
  /** Oldest first: the last one is the payment shown last. */
  readonly payments: readonly RememberedPayment[];
  /** When this order's entry last changed (ms), to keep the most recent orders. */
  readonly at: number;
}

type Store = Readonly<Record<string, OrderPayments>>;

const NOTHING: OrderPayments = { changes: 0, payments: [], at: 0 };

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

function parseRequest(v: unknown): PaymentRequest | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Record<string, unknown>;
  if (!isText(r['orderId']) || !isText(r['providerCode']) || !isText(r['methodCode'])) return null;
  return {
    orderId: r['orderId'],
    providerCode: r['providerCode'],
    methodCode: r['methodCode'],
    ...(isText(r['payerPhone']) ? { payerPhone: r['payerPhone'] } : {}),
  };
}

function parsePayment(v: unknown): RememberedPayment | null {
  if (!v || typeof v !== 'object') return null;
  const p = v as Record<string, unknown>;
  const request = parseRequest(p['request']);
  if (!isText(p['id']) || !isText(p['providerCode']) || !isText(p['key']) || !request) return null;
  return {
    id: p['id'],
    providerCode: p['providerCode'],
    key: p['key'],
    request,
    ...(p['claimed'] === true ? { claimed: true } : {}),
    ...(p['claimed'] === true && p['mismatch'] === true ? { mismatch: true } : {}),
    ...(p['claimed'] === true && typeof p['answeredAt'] === 'number'
      ? { answeredAt: p['answeredAt'] }
      : {}),
  };
}

/** The stored value, read defensively: anything unreadable is dropped, never thrown. */
export function parseStore(raw: string | null): Store {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const store: Record<string, OrderPayments> = {};
    for (const [orderId, entry] of Object.entries(value as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      const payments = Array.isArray(e['payments'])
        ? e['payments'].map(parsePayment).filter((p): p is RememberedPayment => p !== null)
        : [];
      store[orderId] = {
        changes:
          typeof e['changes'] === 'number' && Number.isInteger(e['changes']) && e['changes'] > 0
            ? e['changes']
            : 0,
        payments,
        at: typeof e['at'] === 'number' ? e['at'] : 0,
      };
    }
    return store;
  } catch {
    return {};
  }
}

function readStore(): Store {
  try {
    return parseStore(storage()?.getItem(PAYMENTS_KEY) ?? null);
  } catch {
    return {};
  }
}

function writeStore(store: Store): void {
  const kept = Object.entries(store)
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, MAX_ORDERS);
  try {
    storage()?.setItem(PAYMENTS_KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Ignored: nothing is remembered (R7).
  }
}

function update(orderId: string, now: number, change: (entry: OrderPayments) => OrderPayments) {
  const store = readStore();
  writeStore({ ...store, [orderId]: { ...change(store[orderId] ?? NOTHING), at: now } });
}

/** What this browser remembers of an order's payments. */
export function orderPayments(orderId: string): OrderPayments {
  return readStore()[orderId] ?? NOTHING;
}

/**
 * SPEC-045-02 v3 (review FEAT-045 M3): the payments remembered for the order, or null when the
 * memory holds nothing for it at all (forgotten as a whole at « Déconnexion », a storage that
 * refuses, an order among the oldest dropped) — a screen then keeps what it shows.
 */
export function rememberedPaymentIds(orderId: string): ReadonlySet<string> | null {
  const entry = readStore()[orderId];
  return entry ? new Set(entry.payments.map((p) => p.id)) : null;
}

/**
 * R1: « J'ai payé » was answered for one of the order's payments — its money was sent, so the order
 * no longer offers « Choisir un autre moyen de paiement », whichever payment is shown (review
 * FEAT-045 #2).
 */
export function orderClaimed(orderId: string): boolean {
  return orderPayments(orderId).payments.some((p) => p.claimed === true);
}

/** What a payment says of « J'ai payé »'s answer (R1, FEAT-045-Q34). */
function outcomeOf(payment: RememberedPayment): ClaimOutcome {
  return payment.mismatch === true ? 'amount_mismatch' : 'pending';
}

/**
 * FEAT-045-Q34: how « J'ai payé » was answered for the order in this browser, or null — what a
 * screen says then: « Vérification en cours… », or the support. FEAT-045-Q35: the latest answer; one
 * kept without its time counts as the oldest, and between equals the payment shown last wins.
 */
export function orderClaim(orderId: string): ClaimOutcome | null {
  let latest: RememberedPayment | null = null;
  for (const p of orderPayments(orderId).payments) {
    if (p.claimed !== true) continue;
    if (!latest || (p.answeredAt ?? -Infinity) >= (latest.answeredAt ?? -Infinity)) latest = p;
  }
  return latest ? outcomeOf(latest) : null;
}

/**
 * FEAT-045-Q35: how « J'ai payé » was answered for this payment in this browser, or null — what the
 * cart says again when its operator is checked again.
 */
export function paymentClaim(orderId: string, paymentId: string | undefined): ClaimOutcome | null {
  if (paymentId === undefined) return null;
  const payment = orderPayments(orderId).payments.find((p) => p.id === paymentId);
  return payment?.claimed === true ? outcomeOf(payment) : null;
}

/**
 * R1, R3: what « Payer autrement » may cancel — the payments this browser remembers for the order,
 * and `shown` (the page's own), oldest first; never one whose « J'ai payé » was answered.
 */
export function cancellablePayments(orderId: string, shown: readonly string[]): string[] {
  const remembered = orderPayments(orderId).payments;
  const claimed = new Set(remembered.filter((p) => p.claimed === true).map((p) => p.id));
  return [...new Set([...remembered.map((p) => p.id), ...shown])].filter((id) => !claimed.has(id));
}

/**
 * Review FEAT-045 #8: forgotten when the customer signs out — the requests kept hold the number that
 * pays, and the device may be borrowed.
 */
export function forgetAllPayments(): void {
  try {
    storage()?.removeItem(PAYMENTS_KEY);
  } catch {
    // Nothing more to do: a storage that refuses kept nothing (R7).
  }
}

/**
 * R6, R7: remembers a payment just started (or replayed), as the one shown last. Only a payment of
 * a method matched by a transfer receipt — a mobile money wallet — is kept: cash, never.
 */
export function rememberWalletPayment(
  method: PaymentMethodOption,
  payment: StartedPayment,
  now = Date.now(),
): void {
  const { capabilities } = method;
  if (capabilities.matchedByTransferReceipt !== true || capabilities.collectedOnDelivery === true) {
    return;
  }
  update(payment.request.orderId, now, (entry) => {
    const before = entry.payments.find((p) => p.id === payment.id);
    const others = entry.payments.filter((p) => p.id !== payment.id);
    return {
      ...entry,
      payments: [...others, { ...payment, ...claimOf(before) }],
    };
  });
}

/** What a payment keeps of « J'ai payé »'s answer (R1, FEAT-045-Q34, Q35). */
function claimOf(
  payment: RememberedPayment | undefined,
): Pick<RememberedPayment, 'claimed' | 'mismatch' | 'answeredAt'> {
  if (payment?.claimed !== true) return {};
  return {
    claimed: true,
    ...(payment.mismatch === true ? { mismatch: true } : {}),
    ...(payment.answeredAt !== undefined ? { answeredAt: payment.answeredAt } : {}),
  };
}

/**
 * R1: « J'ai payé » was answered — the link no longer shows for this payment. FEAT-045-Q34: and how;
 * a later answer replaces an earlier one. FEAT-045-Q35: and when (`now`).
 */
export function markClaimed(
  orderId: string,
  paymentId: string,
  now = Date.now(),
  outcome: ClaimOutcome = 'pending',
): void {
  update(orderId, now, (entry) => ({
    ...entry,
    payments: entry.payments.map((p) =>
      p.id === paymentId
        ? {
            id: p.id,
            providerCode: p.providerCode,
            key: p.key,
            request: p.request,
            claimed: true,
            ...(outcome === 'amount_mismatch' ? { mismatch: true } : {}),
            answeredAt: now,
          }
        : p,
    ),
  }));
}

/** R3, R8: payments no longer waiting (cancelled, expired) are forgotten. */
export function forgetPayments(
  orderId: string,
  paymentIds: readonly string[],
  now = Date.now(),
): void {
  if (paymentIds.length === 0) return;
  update(orderId, now, (entry) => ({
    ...entry,
    payments: entry.payments.filter((p) => !paymentIds.includes(p.id)),
  }));
}

/** R5: one more « Payer autrement » done for this order; returns the new count. */
export function countChange(orderId: string, now = Date.now()): number {
  const next = orderPayments(orderId).changes + 1;
  update(orderId, now, (entry) => ({ ...entry, changes: next }));
  return next;
}
