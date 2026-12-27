import type { AdminPayment, OrderDropoff, OrderHistoryEntry } from '@djafat/sdk';
import { formatMoney } from './format';
import { PAYMENT_PROVIDER, REFUND_STATUS, wordsOf } from './labels';
import { ORDER_STATUS_WORDS, orderTime, type StatusTone } from './orders';
import { phoneText } from './settings';

/**
 * FEAT-050 — the words of the order panel's address (SPEC-050-02), payment (SPEC-050-03) and history
 * (SPEC-050-04). Pure; `components/OrderSections` draws them.
 */

const text = (value: string | null | undefined): string | null => value?.trim() || null;

/** SPEC-050-02 R1: the address in lines, without those the customer left empty. */
export function addressLines(dropoff: OrderDropoff): readonly string[] {
  const place = [text(dropoff.quartier), text(dropoff.city)].filter((part) => part !== null);
  const landmark = text(dropoff.landmark);
  const door = text(dropoff.doorHint);
  return [
    text(dropoff.label),
    place.length > 0 ? place.join(', ') : null,
    text(dropoff.street),
    landmark && `Repère : ${landmark}`,
    door && `Porte : ${door}`,
    text(dropoff.instructions),
  ].filter((line): line is string => line !== null);
}

/** SPEC-050-02 R2: the recipient's number, to read and to call; null when there is none. */
export function recipientPhone(
  dropoff: OrderDropoff,
): { readonly words: string; readonly href: string } | null {
  const phone = text(dropoff.recipientPhone);
  return phone ? { words: phoneText(phone), href: `tel:${phone.replace(/\s/g, '')}` } : null;
}

/** SPEC-050-02 R3: what « Copier l'adresse » puts in the clipboard; null with nothing to copy. */
export function addressToCopy(dropoff: OrderDropoff): string | null {
  const phone = recipientPhone(dropoff);
  const lines = [...addressLines(dropoff), ...(phone ? [`Tél. ${phone.words}`] : [])];
  return lines.length > 0 ? lines.join('\n') : null;
}

const PAYMENT_STATUS: Readonly<
  Record<string, { readonly words: string; readonly tone: StatusTone }>
> = {
  pending: { words: 'En attente', tone: 'warning' },
  authorized: { words: 'Autorisé', tone: 'info' },
  succeeded: { words: 'Payé', tone: 'success' },
  failed: { words: 'Échoué', tone: 'danger' },
  cancelled: { words: 'Annulé', tone: 'neutral' },
  expired: { words: 'Expiré', tone: 'neutral' },
  refunded: { words: 'Remboursé', tone: 'info' },
  partially_refunded: { words: 'Remboursé en partie', tone: 'info' },
  needs_review: { words: 'À vérifier', tone: 'warning' },
};

export interface PaymentLine {
  readonly id: string;
  readonly method: string;
  readonly amount: string;
  readonly status: { readonly words: string; readonly tone: StatusTone };
  readonly time: string;
  /** The operator's reference; null for support, whom the server does not give it. */
  readonly reference: string | null;
  readonly refunds: ReadonlyArray<{ readonly id: string; readonly words: string }>;
}

/** SPEC-050-03 R1, R2: a payment, for reading only. */
export function paymentLine(payment: AdminPayment, nowMs: number): PaymentLine {
  const cashToCome = payment.providerCode === 'cash' && payment.status === 'pending';
  return {
    id: payment.id,
    method: wordsOf(PAYMENT_PROVIDER, payment.providerCode),
    amount: formatMoney(payment.amount),
    status: cashToCome
      ? { words: 'À payer à la livraison', tone: 'warning' }
      : (PAYMENT_STATUS[payment.status] ?? { words: payment.status, tone: 'neutral' }),
    time: orderTime(payment.updatedAt, nowMs),
    reference: text(payment.providerRef),
    refunds: payment.refunds.map((refund) => ({
      id: refund.id,
      words: `Remboursement de ${formatMoney(refund.amount)} : ${wordsOf(REFUND_STATUS, refund.status)} · ${orderTime(refund.createdAt, nowMs)}`,
    })),
  };
}

const ACTOR: Readonly<Record<string, string>> = {
  customer: 'client',
  restaurant_owner: 'restaurant',
  restaurant_staff: 'restaurant',
  courier: 'livreur',
  support: 'support',
  finance: 'finance',
  admin: 'administrateur',
  super_admin: 'administrateur',
};

/** The server's own reasons, by what stands before « : » (an identifier follows it). */
const REASON: Readonly<Record<string, string>> = {
  'payment.succeeded': 'paiement reçu',
  'payment.on_delivery': 'à payer à la livraison',
  'payment.door_claimed': 'transfert déclaré à la porte',
  'delivery.failed': 'livraison échouée',
  'delivery.cancelled': 'livraison annulée',
};
/** `order_created`, `delivery.accepted`, `payment.succeeded:<id>`: a code, never shown as it is. */
const CODE = /^[a-z]+(?:[._][a-z]+)+(?::\S*)?$/;

function reasonWords(reason: string | null): string | null {
  const said = text(reason);
  if (!said) return null;
  if (CODE.test(said)) return REASON[said.split(':')[0]!] ?? null;
  return `« ${said} »`;
}

export interface HistoryLine {
  readonly time: string;
  readonly words: string;
  /** Who and why: « restaurant », « client · « Trop long » »; null when nothing is known. */
  readonly detail: string | null;
}

const isEvent = (entry: OrderHistoryEntry) => entry.fromStatus === entry.toStatus;
const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

function historyLine(entry: OrderHistoryEntry, nowMs: number): HistoryLine {
  const time = orderTime(entry.at, nowMs);
  const who = entry.actorRole ? (ACTOR[entry.actorRole] ?? null) : null;
  const why = reasonWords(entry.reason);
  // SPEC-050-04 R3: an event is told by its reason, never by the state it leaves unchanged.
  if (isEvent(entry)) return { time, words: why ? capital(why) : 'Événement', detail: who };
  const words =
    entry.fromStatus === null
      ? 'Créée'
      : entry.toStatus === 'placed'
        ? 'Passée'
        : (ORDER_STATUS_WORDS[entry.toStatus] ?? entry.toStatus);
  return { time, words, detail: [who, why].filter((part) => part !== null).join(' · ') || null };
}

/** SPEC-050-04 R1, R2: every line, the oldest first, and the last step (not an event). */
export function historyView(
  history: readonly OrderHistoryEntry[],
  nowMs: number,
): { readonly lines: readonly HistoryLine[]; readonly last: HistoryLine | null } {
  const last = history.filter((entry) => !isEvent(entry)).at(-1);
  return {
    lines: history.map((entry) => historyLine(entry, nowMs)),
    last: last ? historyLine(last, nowMs) : null,
  };
}
