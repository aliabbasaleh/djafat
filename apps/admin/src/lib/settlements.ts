import type { FinanceBalances, RecordSettlementInput, Settlement } from '@djafat/sdk';
import { formatMoney } from './format';
import { PAYMENT_PROVIDER, wordsOf } from './labels';
import { RECEIPT_PROVIDERS, ndjamenaNowInput, parseFcfa } from './receipts';

/**
 * FEAT-051 (SPEC-051-08, F-35): « Saisir un relevé » — what an operator says it paid DJAFAT for a
 * period, and the gap with what DJAFAT expected. Pure: `components/SettlementForm` keeps the state.
 */

export type SettlementField =
  | 'provider'
  | 'from'
  | 'to'
  | 'gross'
  | 'fees'
  | 'expected'
  | 'reference';
export const SETTLEMENT_FIELDS: readonly SettlementField[] = [
  'provider',
  'from',
  'to',
  'gross',
  'fees',
  'expected',
  'reference',
];

/** What is typed: days as `YYYY-MM-DD` (N'Djamena), amounts in FCFA. */
export type SettlementFormValues = Readonly<Record<SettlementField, string>>;

export const NO_STATEMENT: SettlementFormValues = {
  provider: '',
  from: '',
  to: '',
  gross: '',
  fees: '',
  expected: '',
  reference: '',
};

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A day of N'Djamena (UTC+1 all year) at `time`, in UTC; null when it is not a real day. */
function dayToIso(day: string, time: string): string | null {
  if (!DAY_RE.test(day)) return null;
  const at = new Date(`${day}T${time}+01:00`);
  if (Number.isNaN(at.getTime())) return null;
  // « 2026-02-30 » would be read as the 2nd of March.
  return ndjamenaNowInput(at.getTime()).startsWith(day) ? at.toISOString() : null;
}

/** R2: what the operator paid = received − kept; null until both are numbers that make sense. */
export function netOf(values: Pick<SettlementFormValues, 'gross' | 'fees'>): bigint | null {
  const gross = parseFcfa(values.gross);
  const fees = parseFcfa(values.fees);
  return gross === null || fees === null || fees > gross ? null : gross - fees;
}

const AMOUNT_WORDS = 'Écrivez le montant en chiffres, en FCFA.';

/** R3: each field's message, or null. */
export function settlementFieldError(
  field: SettlementField,
  values: SettlementFormValues,
  nowMs: number,
): string | null {
  switch (field) {
    case 'provider':
      return RECEIPT_PROVIDERS.some((p) => p.code === values.provider)
        ? null
        : 'Choisissez l’opérateur.';
    case 'from':
      return dayToIso(values.from, '00:00:00') ? null : 'Indiquez le premier jour du relevé.';
    case 'to':
      if (!dayToIso(values.to, '00:00:00')) return 'Indiquez le dernier jour du relevé.';
      if (values.from && values.to < values.from) return 'Le dernier jour est avant le premier.';
      return values.to > ndjamenaNowInput(nowMs).slice(0, 10)
        ? 'Le dernier jour est dans le futur.'
        : null;
    case 'gross': {
      if (!values.gross.trim()) return 'Indiquez ce que l’opérateur a encaissé.';
      const gross = parseFcfa(values.gross);
      if (gross === null) return AMOUNT_WORDS;
      return gross > 0n ? null : 'Le montant doit être plus grand que 0.';
    }
    case 'fees': {
      if (!values.fees.trim()) return 'Indiquez les frais, ou 0.';
      const fees = parseFcfa(values.fees);
      if (fees === null) return AMOUNT_WORDS;
      const gross = parseFcfa(values.gross);
      return gross !== null && fees > gross ? 'Les frais dépassent le montant encaissé.' : null;
    }
    case 'expected':
      return values.expected.trim() && parseFcfa(values.expected) === null ? AMOUNT_WORDS : null;
    case 'reference':
      return values.reference.trim().length > 200 ? 'La référence a 200 caractères au plus.' : null;
  }
}

/** R1: the body of `POST /admin/settlements`, from valid values. */
export function settlementInput(values: SettlementFormValues): RecordSettlementInput {
  const reference = values.reference.trim();
  const expected = parseFcfa(values.expected);
  return {
    providerCode: values.provider,
    periodStart: dayToIso(values.from, '00:00:00') ?? values.from,
    periodEnd: dayToIso(values.to, '23:59:59') ?? values.to,
    currency: 'XAF',
    grossMinor: (parseFcfa(values.gross) ?? 0n).toString(),
    feesMinor: (parseFcfa(values.fees) ?? 0n).toString(),
    netMinor: (netOf(values) ?? 0n).toString(),
    ...(reference ? { providerReference: reference } : {}),
    ...(expected === null ? {} : { expectedNetMinor: expected.toString() }),
  };
}

const fcfa = (minor: bigint) => formatMoney({ minor: minor.toString(), currency: 'XAF' });

/** R2: the net as it is typed. */
export function netWords(values: Pick<SettlementFormValues, 'gross' | 'fees'>): string {
  const net = netOf(values);
  return net === null ? '…' : fcfa(net);
}

/** R4: what the ledger still waits for, every operator together (it does not tell them apart). */
export function waitingFromOperators(balances: FinanceBalances | null): string | null {
  const clearing = balances?.globalAccounts.find((account) => account.code === 'PSP_CLEARING');
  return clearing ? formatMoney(clearing.balance) : null;
}

/** R5: the gap of a statement — what was expected, from the server's note; null without one. */
export function expectedWords(settlement: Settlement): string | null {
  const found = /^Expected net (\d+) /.exec(settlement.reconciliationNotes ?? '');
  return found ? `${fcfa(BigInt(found[1]!))} attendus` : null;
}

/** R5: what is said once it is recorded. */
export function settlementRecorded(settlement: Settlement): {
  readonly tone: 'success' | 'warning';
  readonly text: string;
} {
  const paid = `Relevé ${wordsOf(PAYMENT_PROVIDER, settlement.providerCode)} enregistré : ${formatMoney(settlement.net)} versés à DJAFAT`;
  if (settlement.status !== 'discrepancy') return { tone: 'success', text: `${paid}.` };
  const expected = expectedWords(settlement);
  return {
    tone: 'warning',
    text: `${paid}${expected ? `, ${expected}` : ''}. Écart à vérifier avec l’opérateur.`,
  };
}

/** The period of a statement in N'Djamena's days: « 21 déc. 2026 – 27 déc. 2026 ». */
export function settlementPeriod(
  settlement: Pick<Settlement, 'periodStart' | 'periodEnd'>,
): string {
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString('fr-FR', {
      timeZone: 'Africa/Ndjamena',
      dateStyle: 'medium',
    });
  return `${day(settlement.periodStart)} – ${day(settlement.periodEnd)}`;
}
