import { describe, expect, it } from 'vitest';
import type { FinanceBalances, Settlement } from '@djafat/sdk';
import {
  NO_STATEMENT,
  SETTLEMENT_FIELDS,
  netWords,
  settlementFieldError,
  settlementInput,
  settlementPeriod,
  settlementRecorded,
  waitingFromOperators,
  type SettlementFormValues,
} from './settlements';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-08, F-35).

const plain = (text: string) => text.replace(/\s/g, ' ');
const xaf = (minor: string) => ({ minor, currency: 'XAF' });
// 2026-12-28 00:30 in N'Djamena: still the 27th in UTC.
const NOW = Date.UTC(2026, 11, 27, 23, 30);

const good: SettlementFormValues = {
  provider: 'airtel_money',
  from: '2026-12-21',
  to: '2026-12-27',
  gross: '100 000',
  fees: '2 000',
  expected: '',
  reference: '  REL-52 ',
};
const errorsOf = (over: Partial<SettlementFormValues>): Partial<SettlementFormValues> => {
  const errors: Partial<Record<keyof SettlementFormValues, string>> = {};
  for (const field of SETTLEMENT_FIELDS) {
    const error = settlementFieldError(field, { ...good, ...over }, NOW);
    if (error) errors[field] = error;
  }
  return errors;
};

describe('SPEC-051-08 — « Saisir un relevé »', () => {
  it('SPEC-051-08-SC01 — la période part en UTC, du premier au dernier jour de N’Djamena, le net calculé', () => {
    expect(errorsOf({})).toEqual({});
    expect(settlementInput(good)).toEqual({
      providerCode: 'airtel_money',
      periodStart: '2026-12-20T23:00:00.000Z',
      periodEnd: '2026-12-27T22:59:59.000Z',
      currency: 'XAF',
      grossMinor: '100000',
      feesMinor: '2000',
      netMinor: '98000',
      providerReference: 'REL-52',
    });
    expect(settlementInput({ ...good, expected: '99 500', reference: '' })).toMatchObject({
      expectedNetMinor: '99500',
    });
    expect(settlementInput({ ...good, reference: ' ' })).not.toHaveProperty('providerReference');
  });

  it('SPEC-051-08-SC02 — le net s’affiche pendant la saisie, jamais négatif', () => {
    expect(plain(netWords(good))).toBe('98 000 FCFA');
    expect(netWords({ gross: '', fees: '' })).toBe('…');
    expect(netWords({ gross: '1000', fees: '2000' })).toBe('…');
  });

  it('SPEC-051-08-SC03 — ce qui manque ou ne peut pas être vrai est dit sous son champ', () => {
    expect(Object.keys(errorsOf(NO_STATEMENT))).toEqual([
      'provider',
      'from',
      'to',
      'gross',
      'fees',
    ]);
    expect(errorsOf({ to: '2026-12-20' })).toEqual({
      to: 'Le dernier jour est avant le premier.',
    });
    // Today, in N'Djamena, is accepted; tomorrow is not.
    expect(errorsOf({ to: '2026-12-28' })).toEqual({});
    expect(errorsOf({ to: '2026-12-29' })).toEqual({ to: 'Le dernier jour est dans le futur.' });
    expect(errorsOf({ from: '2026-02-30' })).toHaveProperty('from');
    expect(errorsOf({ gross: '0', fees: '0' })).toHaveProperty('gross');
    expect(errorsOf({ gross: '12,5' })).toHaveProperty('gross');
    expect(errorsOf({ fees: '100 001' })).toEqual({
      fees: 'Les frais dépassent le montant encaissé.',
    });
    expect(errorsOf({ expected: 'rien' })).toHaveProperty('expected');
  });

  const settlement = (over: Partial<Settlement> = {}): Settlement => ({
    id: 's1',
    providerCode: 'airtel_money',
    periodStart: '2026-12-20T23:00:00.000Z',
    periodEnd: '2026-12-27T22:59:59.000Z',
    gross: xaf('100000'),
    fees: xaf('2000'),
    net: xaf('98000'),
    status: 'reconciled',
    reconciliationNotes: null,
    ...over,
  });

  it('SPEC-051-08-SC04 — enregistré, puis l’écart dit avec ce qui était attendu', () => {
    const done = settlementRecorded(settlement());
    expect(done.tone).toBe('success');
    expect(plain(done.text)).toBe('Relevé Airtel Money enregistré : 98 000 FCFA versés à DJAFAT.');
    const gap = settlementRecorded(
      settlement({
        status: 'discrepancy',
        reconciliationNotes: 'Expected net 99500 but provider reported 98000.',
      }),
    );
    expect(gap.tone).toBe('warning');
    expect(plain(gap.text)).toBe(
      'Relevé Airtel Money enregistré : 98 000 FCFA versés à DJAFAT, 99 500 FCFA attendus. Écart à vérifier avec l’opérateur.',
    );
  });

  it('SPEC-051-08-SC05 — la période se lit en jours de N’Djamena, le solde du grand livre en FCFA', () => {
    expect(plain(settlementPeriod(settlement()))).toBe('21 déc. 2026 – 27 déc. 2026');
    const balances = {
      restaurantTotals: [],
      courierTotals: [],
      globalAccounts: [
        { code: 'DJAFAT_BANK', currency: 'XAF', balance: xaf('1') },
        { code: 'PSP_CLEARING', currency: 'XAF', balance: xaf('125000') },
      ],
    } satisfies FinanceBalances;
    expect(plain(waitingFromOperators(balances) ?? '')).toBe('125 000 FCFA');
    expect(waitingFromOperators(null)).toBeNull();
  });
});
