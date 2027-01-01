import {
  ApiClientError,
  NETWORK_MESSAGE,
  refusalText,
  type PaymentMethodOption,
} from '@djafat/sdk';
import { api } from './api';

/**
 * FEAT-045 (SPEC-045-02 R3, R4, R10, F-06): « Payer autrement » — the order's methods read again,
 * then each mobile money payment still waiting cancelled, one after the other, each answer read
 * (a 200 may say the payment was paid or expired meanwhile). Only then may another way be chosen:
 * paying first would leave a moment where the mobile money could succeed too (FEAT-045-Q13).
 * Every message is French: the server's own text never reaches the customer on these paths.
 */

/** SPEC-045-02 R2: the warning's words. Titles keep « ? » with their last word. */
export const CHANGE_LINK = 'Choisir un autre moyen de paiement';
export const CHANGE_TITLE = 'Payer autrement\u00a0?';
export const CHANGE_TEXT =
  'Si vous avez déjà envoyé l’argent, ne changez pas : indiquez plutôt le numéro de transaction.';
export const CHANGE_CONFIRM = 'Payer autrement';

/** SPEC-045-02 R10. */
export const CHANGE_FAILED =
  'Le changement de moyen de paiement n’a pas abouti. Réessayez dans un instant.';
export const PAYMENT_FAILED = 'Le paiement n’a pas pu être lancé. Réessayez dans un instant.';
export const CASH_REFUSED = 'Le paiement à la livraison n’est pas possible pour cette commande.';
/** SPEC-045-02 R2, R10 v3 (review FEAT-045 2.3): the window closed after a change stopped midway. */
export const CHANGE_STOPPED =
  'Le changement de moyen de paiement s’est arrêté en route : choisissez de nouveau comment payer.';
/** SPEC-045-02 v3 (review FEAT-045 M3): the payment shown was forgotten by another tab. */
export const PAYMENT_GONE = 'Ce paiement n’attend plus : choisissez de nouveau comment payer.';
/** SPEC-045-02 R10 v3: « J'ai payé » refused, the payment no longer waits (`PAYMENT_INVALID_STATE`). */
export const CLAIM_REFUSED =
  'Ce paiement n’attend plus de transfert. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.';
/** SPEC-028-02 R5: « J'ai payé » answered « montant différent » (FEAT-045-Q34: in every tab too). */
export const CLAIM_MISMATCH =
  'Le montant reçu ne correspond pas au total. Contactez le support DJAFAT.';

/** Stopped there (network, server): what is cancelled stays so; the same keys try again. */
export interface ChangeFailed {
  readonly kind: 'failed';
  readonly message: string;
  /** SPEC-045-02 R10 v3 (review FEAT-045 2.3): R3.1's list, or null when it could not be read. */
  readonly methods: PaymentMethodOption[] | null;
  /** Answered cancelled, or found no longer waiting, before the stop. */
  readonly cancelled: readonly string[];
  /** The cancel that got no clear answer (network, server, anything else), or null. */
  readonly unsure: string | null;
}

export type ChangeOutcome =
  /** Every payment cancelled (or no longer waiting): the methods the order allows now. */
  | {
      readonly kind: 'ready';
      readonly methods: PaymentMethodOption[];
      readonly cancelled: readonly string[];
    }
  /** Paid meanwhile: nothing more is cancelled, nothing is created. */
  | { readonly kind: 'paid' }
  /** The order's time ran out. */
  | { readonly kind: 'expired' }
  | ChangeFailed;

/**
 * Where an order that is no longer « à payer » went: expired, or anything further (`paid`: placed,
 * paid, or cancelled by the support — the order's page then shows its real status), or unknown.
 */
async function orderMoved(orderId: string): Promise<'paid' | 'expired' | null> {
  try {
    const order = await api.orders.get(orderId);
    if (order.status === 'expired') return 'expired';
    return order.status === 'awaiting_payment' ? null : 'paid';
  } catch {
    return null;
  }
}

const isNetwork = (err: unknown) => err instanceof ApiClientError && err.code === 'NETWORK';

/** R10 v3 (review FEAT-045 2.3): the stop, with what was read and sent before it. */
function stopped(
  err: unknown,
  methods: PaymentMethodOption[] | null,
  cancelled: readonly string[],
  unsure: string | null,
): ChangeFailed {
  return {
    kind: 'failed',
    message: isNetwork(err) ? NETWORK_MESSAGE : CHANGE_FAILED,
    methods,
    cancelled: [...cancelled],
    unsure,
  };
}

/**
 * R3, R4: the change itself. `paymentIds`: the order's mobile money payments this browser knows,
 * oldest first; `keyFor`: each cancel's `Idempotency-Key` for this attempt (R5).
 */
export async function changePaymentMethod(
  orderId: string,
  paymentIds: readonly string[],
  keyFor: (paymentId: string) => string,
): Promise<ChangeOutcome> {
  let methods: PaymentMethodOption[];
  try {
    methods = await api.payments.methodsForOrder(orderId);
  } catch (err) {
    if (err instanceof ApiClientError && err.status === 409) {
      const moved = await orderMoved(orderId);
      if (moved) return { kind: moved };
    }
    return stopped(err, null, [], null); // nothing was sent
  }
  const cancelled: string[] = [];
  for (const id of new Set(paymentIds)) {
    try {
      const { payment } = await api.payments.cancel(keyFor(id), id);
      if (payment.status === 'succeeded') return { kind: 'paid' };
      if (payment.status === 'expired') return { kind: 'expired' };
      cancelled.push(id);
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'PAYMENT_ALREADY_COMPLETED') return { kind: 'paid' };
        // Not waiting anymore (already cancelled, failed, expired; or its wallet is gone): the next.
        if (err.code === 'PAYMENT_INVALID_STATE' || err.status === 404) {
          cancelled.push(id);
          continue;
        }
      }
      // No clear answer: this one may be cancelled or not (review FEAT-045 2.3).
      return stopped(err, methods, cancelled, id);
    }
  }
  return { kind: 'ready', methods, cancelled };
}

/**
 * SPEC-045-02 R2, R10 v3 (review FEAT-045 2.3): what the failed attempts of one « Payer autrement »
 * sent — the attempts of an open window use the same keys, so a cancel answered once stays
 * cancelled. Null while nothing was sent: closing the window then changes nothing.
 */
export interface StoppedChange {
  /** The latest list read in R3.1, or null if none could be read. */
  readonly methods: PaymentMethodOption[] | null;
  /** Answered cancelled, or no longer waiting: forgotten when the window closes. */
  readonly cancelled: readonly string[];
  /** Without a clear answer: kept in the memory, a later change cancels them. */
  readonly unsure: readonly string[];
}

export function stoppedChange(
  before: StoppedChange | null,
  failed: ChangeFailed,
): StoppedChange | null {
  const cancelled = [...new Set([...(before?.cancelled ?? []), ...failed.cancelled])];
  const unsure = [
    ...new Set([...(before?.unsure ?? []), ...(failed.unsure === null ? [] : [failed.unsure])]),
  ].filter((id) => !cancelled.includes(id));
  if (cancelled.length === 0 && unsure.length === 0) return null;
  return { methods: failed.methods ?? before?.methods ?? null, cancelled, unsure };
}

export const CLAIM_FAILED = 'Vérification impossible pour le moment.';

/**
 * SPEC-045-02 R10 v3: why « J'ai payé » failed — a payment that no longer waits (cancelled
 * meanwhile, in another tab for instance) is said in French, never with the server's text.
 * FEAT-051 (SPEC-051-06, audit FE-23): neither are the other refusals.
 */
export function claimFailure(err: unknown): string {
  return refusalText(err, CLAIM_FAILED, { codes: { PAYMENT_INVALID_STATE: CLAIM_REFUSED } });
}

/** SPEC-051-06: the same button at the door, where the courier must be on the order. */
export const DOOR_TOO_EARLY =
  'Aucun livreur n’est encore sur votre commande : vous pourrez payer par mobile money quand il sera là.';
export const DOOR_CHANGED =
  'Cette commande n’attend plus ce paiement. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.';
export function doorPaymentFailure(err: unknown): string {
  return refusalText(err, CLAIM_FAILED, {
    messages: [[/no courier is on this order/i, DOOR_TOO_EARLY]],
    codes: { PAYMENT_INVALID_STATE: DOOR_CHANGED },
  });
}

/**
 * R10: why a new payment could not start, in French — or the order moved on (paid, expired) and
 * the page must follow it.
 */
export async function paymentStartFailure(
  orderId: string,
  err: unknown,
): Promise<
  | { readonly kind: 'paid' }
  | { readonly kind: 'expired' }
  | { readonly kind: 'failed'; readonly message: string }
> {
  if (err instanceof ApiClientError) {
    if (err.code === 'NETWORK') return { kind: 'failed', message: NETWORK_MESSAGE };
    if (err.code === 'COD_LIMIT') return { kind: 'failed', message: CASH_REFUSED };
    if (err.code === 'ORDER_INVALID_TRANSITION') {
      const moved = await orderMoved(orderId);
      if (moved) return { kind: moved };
    }
  }
  return { kind: 'failed', message: PAYMENT_FAILED };
}

/** R5: a cancel's key for one attempt of « Payer autrement ». */
export function cancelKey(paymentId: string, attempt: string): string {
  return `cancel-${paymentId}-${attempt}`;
}

function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

/**
 * R5: a fresh key (32 hexadecimal characters) — from `crypto.getRandomValues`, which every page
 * has: `crypto.randomUUID` exists only on HTTPS pages (review FEAT-045 #10).
 */
export function newKey(random: (n: number) => Uint8Array = randomBytes): string {
  return Array.from(random(16), (b) => b.toString(16).padStart(2, '0')).join('');
}
