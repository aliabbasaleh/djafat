import {
  ApiClientError,
  NETWORK_MESSAGE,
  courierCashLevel,
  phoneFieldError,
  phoneForSending,
  type CourierCashStatus,
  type MobileMoneyReceipt,
  type RecordReceiptInput,
  type RecordReceiptResult,
} from '@djafat/sdk';
import type { MoneyJson } from '@djafat/types';
import { formatMoney } from './format';
import { PAYMENT_PROVIDER, courierName, wordsOf } from './labels';
import { orderTime } from './orders';
import { phoneText } from './settings';

/**
 * FEAT-035 (SPEC-035-01, SPEC-035-02): the « Reçus mobile money » tab of the Finance page — the
 * transfers DJAFAT's merchant phone received and nothing used yet, recording one, and marking one as
 * a courier's cash remittance. Pure: the screens keep the state and call these functions.
 */

/** FEAT-035-Q11: the three wallets DJAFAT knows; the server refuses one that is not configured. */
export const RECEIPT_PROVIDERS: ReadonlyArray<{ readonly code: string; readonly label: string }> = [
  'airtel_money',
  'tigo_cash',
  'moov_money',
].map((code) => ({
  code,
  label: wordsOf(PAYMENT_PROVIDER, code),
}));

/** SPEC-035-01 R3. */
export const RECEIPTS_EMPTY =
  'Aucun reçu en attente. Les transferts reçus sur le téléphone marchand et pas encore utilisés apparaissent ici.';

/** SPEC-035-01 R3 / FEAT-035-AC05: how a receipt settles an order without hand matching. */
export const MATCHING_NOTE =
  'Quand un reçu est enregistré, DJAFAT le rapproche seul de la commande qui l’attend si une seule correspond. Sinon, le client retape son numéro de transaction sur la page de sa commande.';

/** The server sends at most 200 (`listUnmatched`, `take: 200`). */
export const RECEIPTS_LIMIT = 200;
export const RECEIPTS_TRUNCATED = 'Seuls les 200 reçus les plus récents sont affichés.';

/** SPEC-035-02 R1: a finance account without an admin role cannot list the couriers. */
export const REMIT_ADMINS_ONLY =
  'Seul un administrateur peut rattacher un reçu aux espèces d’un livreur.';

export interface ReceiptRow {
  readonly id: string;
  readonly when: string;
  readonly operator: string;
  readonly amount: string;
  readonly reference: string;
  readonly sender: string;
}

/** SPEC-035-01 R3: one receipt in words — time in N'Djamena, operator, FCFA, grouped number. */
export function receiptRow(receipt: MobileMoneyReceipt, nowMs: number): ReceiptRow {
  return {
    id: receipt.id,
    when: orderTime(receipt.receivedAt, nowMs),
    operator: wordsOf(PAYMENT_PROVIDER, receipt.providerCode),
    amount: formatMoney(receipt.amount),
    reference: receipt.transactionRef,
    sender: phoneText(receipt.senderPhone),
  };
}

// ── « Saisir un reçu » ──────────────────────────────────────────────────────────

export type ReceiptField = 'provider' | 'reference' | 'amount' | 'sender' | 'receivedAt';
export const RECEIPT_FIELDS: readonly ReceiptField[] = [
  'provider',
  'reference',
  'amount',
  'sender',
  'receivedAt',
];

export interface ReceiptFormValues {
  readonly provider: string;
  readonly reference: string;
  readonly amount: string;
  readonly sender: string;
  /** `YYYY-MM-DDTHH:MM`, N'Djamena time (a `datetime-local` field). */
  readonly receivedAt: string;
}

/** FEAT-035-Q12: N'Djamena is UTC+1 all year (no summer time). */
const NDJAMENA_OFFSET_MS = 60 * 60 * 1000;
const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** The value of the date-time field for `now`, in N'Djamena time, whatever the computer's zone. */
export function ndjamenaNowInput(nowMs: number): string {
  return new Date(nowMs + NDJAMENA_OFFSET_MS).toISOString().slice(0, 16);
}

/** `2026-12-13T11:02` (N'Djamena) → `2026-12-13T11:02:00+01:00`; null when not a real date. */
export function ndjamenaInputToIso(value: string): string | null {
  const m = LOCAL_RE.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as [number, number, number, number, number, number];
  const utc = Date.UTC(y, mo - 1, d, h, mi);
  const back = new Date(utc);
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || h > 23 || mi > 59) return null;
  return `${value.trim()}:00+01:00`;
}

const SPACES = /\s/g; // `\s` also matches the no-break spaces (U+00A0, U+202F).

/** « 12 500 » → 12500n; null when anything but digits (and reading spaces) is typed. */
export function parseFcfa(text: string): bigint | null {
  const digits = text.replace(SPACES, '');
  return /^\d+$/.test(digits) ? BigInt(digits) : null;
}

/** SPEC-035-01 R4: each field's message, or null. */
export function receiptFieldError(
  field: ReceiptField,
  values: ReceiptFormValues,
  nowMs: number,
): string | null {
  switch (field) {
    case 'provider':
      return RECEIPT_PROVIDERS.some((p) => p.code === values.provider)
        ? null
        : 'Choisissez l’opérateur.';
    case 'reference': {
      const ref = values.reference.trim();
      if (!ref) return 'Indiquez le numéro de transaction.';
      return ref.length > 80 ? 'Le numéro de transaction a 80 caractères au plus.' : null;
    }
    case 'amount': {
      if (!values.amount.trim()) return 'Indiquez le montant reçu.';
      const amount = parseFcfa(values.amount);
      if (amount === null) return 'Écrivez le montant en chiffres, en FCFA.';
      return amount > 0n ? null : 'Le montant doit être plus grand que 0.';
    }
    case 'sender':
      return phoneFieldError(
        values.sender,
        'mobile_money',
        'Indiquez le numéro qui a envoyé l’argent.',
      );
    case 'receivedAt': {
      if (!values.receivedAt.trim()) return 'Indiquez la date et l’heure de réception.';
      const iso = ndjamenaInputToIso(values.receivedAt);
      if (!iso) return 'Indiquez la date et l’heure de réception.';
      return new Date(iso).getTime() > nowMs ? 'La date est dans le futur.' : null;
    }
  }
}

/** The body of `POST /payments/mobile-money/receipts`, from valid values. */
export function receiptInput(values: ReceiptFormValues): RecordReceiptInput {
  const amount = parseFcfa(values.amount) ?? 0n;
  return {
    providerCode: values.provider,
    transactionRef: values.reference.trim(),
    amount: { minor: amount.toString(), currency: 'XAF' },
    senderPhone: phoneForSending(values.sender),
    receivedAt: ndjamenaInputToIso(values.receivedAt) ?? values.receivedAt,
  };
}

/** SPEC-035-01 R5. */
export function recordedMessage(result: RecordReceiptResult): string {
  return result.matchedPaymentId
    ? 'Reçu enregistré : il a réglé une commande en attente.'
    : 'Reçu enregistré. Aucune commande ne lui correspond pour l’instant : il reste dans la liste.';
}

const codeOf = (err: ApiClientError) => String(err.code);

/** SPEC-035-01 R6: a refusal in French, under its field when it has one. */
export function recordError(err: unknown): {
  readonly field: ReceiptField | null;
  readonly message: string;
} {
  if (!(err instanceof ApiClientError)) {
    return { field: null, message: 'Le reçu n’a pas pu être enregistré : réessayez.' };
  }
  const code = codeOf(err);
  if (code === 'RECEIPT_ALREADY_RECORDED') {
    return {
      field: 'reference',
      message: 'Ce numéro de transaction est déjà enregistré pour cet opérateur.',
    };
  }
  if (code === 'PROVIDER_UNAVAILABLE') {
    return { field: 'provider', message: 'Cet opérateur n’est pas actif sur DJAFAT.' };
  }
  if (code === 'VALIDATION_ERROR') {
    if (/future/i.test(err.message))
      return { field: 'receivedAt', message: 'La date est dans le futur.' };
    if (/transaction/i.test(err.message)) {
      return { field: 'reference', message: 'Ce numéro de transaction n’est pas valide.' };
    }
    if (/phone/i.test(err.message)) {
      return { field: 'sender', message: 'Ce numéro n’est pas un numéro Mobile Money valide.' };
    }
    return { field: null, message: 'Vérifiez les informations du reçu.' };
  }
  if (code === 'NETWORK') return { field: null, message: NETWORK_MESSAGE };
  if (err.status === 403) {
    return { field: null, message: 'Votre compte ne peut pas enregistrer de reçu.' };
  }
  return { field: null, message: 'Le reçu n’a pas pu être enregistré : réessayez.' };
}

// ── « Versement d'un livreur » ───────────────────────────────────────────────────

export interface CourierCashEntry {
  readonly userId: string;
  readonly person: { readonly fullName: string | null; readonly phone: string } | null;
  readonly cash: CourierCashStatus | null;
}

export interface CashHolder {
  readonly userId: string;
  readonly name: string;
  readonly phone: string;
  readonly held: string;
  readonly heldMinor: bigint;
  readonly blocked: boolean;
  /** SPEC-035-02 R2: shown, flagged; the server refuses anyway. */
  readonly lessThanReceipt: boolean;
}

/** SPEC-035-02 R2: couriers holding cash, the most loaded first (then by name). */
export function cashHolders(
  entries: readonly CourierCashEntry[],
  receiptAmount: MoneyJson,
): CashHolder[] {
  const wanted = BigInt(receiptAmount.minor);
  return entries
    .filter((e): e is CourierCashEntry & { cash: CourierCashStatus } => e.cash !== null)
    .map((e) => {
      const heldMinor = BigInt(e.cash.held.minor);
      const who = courierName(e.userId, e.person);
      return {
        userId: e.userId,
        name: who.name,
        phone: who.phone ? phoneText(who.phone) : '—',
        held: formatMoney(e.cash.held),
        heldMinor,
        blocked: courierCashLevel(e.cash) === 'blocked',
        lessThanReceipt: heldMinor < wanted,
      };
    })
    .filter((h) => h.heldMinor > 0n)
    .sort((a, b) =>
      a.heldMinor === b.heldMinor
        ? a.name.localeCompare(b.name, 'fr')
        : a.heldMinor > b.heldMinor
          ? -1
          : 1,
    );
}

/** SPEC-035-02 R5. */
export function remittedMessage(name: string, cashHeld: MoneyJson): string {
  return `Versement enregistré : ${name} a encore ${formatMoney(cashHeld)} sur lui.`;
}

/** SPEC-035-02 R6. */
export function remitErrorMessage(err: unknown): string {
  if (!(err instanceof ApiClientError))
    return 'Le versement n’a pas pu être enregistré : réessayez.';
  const code = codeOf(err);
  if (code === 'REMITTANCE_EXCEEDS_CASH_HELD') {
    return 'Ce livreur a moins d’espèces sur lui que ce reçu.';
  }
  if (code === 'PAYMENT_INVALID_STATE') return 'Ce reçu a déjà été utilisé.';
  if (code === 'NOT_FOUND') return 'Ce reçu n’existe plus.';
  if (code === 'NETWORK') return NETWORK_MESSAGE;
  if (err.status === 403) return 'Votre compte ne peut pas rattacher ce reçu.';
  return 'Le versement n’a pas pu être enregistré : réessayez.';
}

/** SPEC-035-02 R6: after these refusals the list is read again (the receipt moved on). */
export function remitErrorRefreshes(err: unknown): boolean {
  return (
    err instanceof ApiClientError && ['PAYMENT_INVALID_STATE', 'NOT_FOUND'].includes(codeOf(err))
  );
}
