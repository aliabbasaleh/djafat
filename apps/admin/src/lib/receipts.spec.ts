import { describe, expect, it } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, type MobileMoneyReceipt } from '@djafat/sdk';
import {
  MATCHING_NOTE,
  RECEIPT_FIELDS,
  RECEIPT_PROVIDERS,
  cashHolders,
  ndjamenaInputToIso,
  ndjamenaNowInput,
  parseFcfa,
  receiptFieldError,
  receiptInput,
  receiptRow,
  recordError,
  recordedMessage,
  remitErrorMessage,
  remitErrorRefreshes,
  remittedMessage,
  type ReceiptFormValues,
} from './receipts';

// FEAT-035 — docs/features/FEAT-035-argent-du-pilote (SPEC-035-01, SPEC-035-02).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });
const err = (status: number, code: string, message = 'x') =>
  new ApiClientError({ status, code: code as never, message });
// 2026-12-13 12:00 in N'Djamena (11:00 UTC).
const NOW = Date.UTC(2026, 11, 13, 11, 0);

const receipt = (over: Partial<MobileMoneyReceipt> = {}): MobileMoneyReceipt => ({
  id: 'r1',
  providerCode: 'airtel_money',
  transactionRef: 'MP2412.1102.A1',
  amount: xaf('5000'),
  senderPhone: '+23566123456',
  receivedAt: '2026-12-13T10:02:00.000Z',
  status: 'unmatched',
  paymentId: null,
  ...over,
});

describe('SPEC-035-01 — les reçus en attente', () => {
  it('SPEC-035-01-SC02 — un reçu en mots : heure de N’Djamena, opérateur, FCFA, numéro groupé', () => {
    const row = receiptRow(receipt(), NOW);
    expect(row.when).toBe('11:02');
    expect(row.operator).toBe('Airtel Money');
    expect(row.amount.replace(/\s/g, ' ')).toBe('5 000 FCFA');
    expect(row.reference).toBe('MP2412.1102.A1');
    expect(row.sender.replace(/\s/g, ' ')).toBe('+235 66 12 34 56');
    // Another day: the date comes first.
    expect(receiptRow(receipt({ receivedAt: '2026-12-11T16:56:00.000Z' }), NOW).when).toBe(
      '11 déc., 17:56',
    );
  });

  it('SPEC-035-01-SC08 — la phrase sur le rapprochement automatique dit les deux chemins', () => {
    expect(MATCHING_NOTE).toContain('DJAFAT le rapproche seul');
    expect(MATCHING_NOTE).toContain('le client retape son numéro de transaction');
  });

  it('SPEC-035-01-SC04 — trois opérateurs proposés, en mots', () => {
    expect(RECEIPT_PROVIDERS.map((p) => p.label)).toEqual([
      'Airtel Money',
      'Tigo Cash',
      'Moov Money',
    ]);
  });
});

describe('SPEC-035-01 — « Saisir un reçu »', () => {
  const good: ReceiptFormValues = {
    provider: 'airtel_money',
    reference: '  MP2412.1102.A1 ',
    amount: '12 500',
    sender: '66 12 34 56',
    receivedAt: '2026-12-13T11:02',
  };
  const errorsOf = (values: ReceiptFormValues) =>
    Object.fromEntries(RECEIPT_FIELDS.map((f) => [f, receiptFieldError(f, values, NOW)]));

  it('SPEC-035-01-SC04 — un reçu juste passe, et part au bon format', () => {
    expect(Object.values(errorsOf(good)).filter(Boolean)).toEqual([]);
    expect(receiptInput(good)).toEqual({
      providerCode: 'airtel_money',
      transactionRef: 'MP2412.1102.A1',
      amount: { minor: '12500', currency: 'XAF' },
      senderPhone: '+23566123456',
      receivedAt: '2026-12-13T11:02:00+01:00',
    });
  });

  it('SPEC-035-01-SC04 — chaque champ dit son erreur en français', () => {
    const e = errorsOf({
      provider: '',
      reference: ' ',
      amount: '0',
      sender: '22 51 00 00',
      receivedAt: '2026-12-14T09:00',
    });
    expect(e['provider']).toBe('Choisissez l’opérateur.');
    expect(e['reference']).toBe('Indiquez le numéro de transaction.');
    expect(e['amount']).toBe('Le montant doit être plus grand que 0.');
    expect(e['sender']).toMatch(/\S/); // a fixed line is no Mobile Money number (SPEC-024-02's words)
    expect(e['receivedAt']).toBe('La date est dans le futur.');
    expect(receiptFieldError('amount', { ...good, amount: '12a' }, NOW)).toBe(
      'Écrivez le montant en chiffres, en FCFA.',
    );
    expect(receiptFieldError('amount', { ...good, amount: '' }, NOW)).toBe(
      'Indiquez le montant reçu.',
    );
    expect(receiptFieldError('reference', { ...good, reference: 'x'.repeat(81) }, NOW)).toBe(
      'Le numéro de transaction a 80 caractères au plus.',
    );
    expect(receiptFieldError('receivedAt', { ...good, receivedAt: '' }, NOW)).toBe(
      'Indiquez la date et l’heure de réception.',
    );
    expect(receiptFieldError('sender', { ...good, sender: '' }, NOW)).toBe(
      'Indiquez le numéro qui a envoyé l’argent.',
    );
  });

  it('SPEC-035-01-SC04 — montants lus en entiers, espaces de lecture acceptés', () => {
    expect(parseFcfa('12 500')).toBe(12500n);
    expect(parseFcfa('12 500')).toBe(12500n);
    expect(parseFcfa('1.5')).toBeNull();
    expect(parseFcfa('-3')).toBeNull();
  });

  it('SPEC-035-01 R4 — l’heure de N’Djamena, quel que soit le fuseau de l’ordinateur', () => {
    expect(ndjamenaNowInput(NOW)).toBe('2026-12-13T12:00');
    expect(ndjamenaInputToIso('2026-12-13T12:00')).toBe('2026-12-13T12:00:00+01:00');
    expect(new Date(ndjamenaInputToIso('2026-12-13T12:00') ?? '').getTime()).toBe(NOW);
    expect(ndjamenaInputToIso('2026-02-30T10:00')).toBeNull();
    expect(ndjamenaInputToIso('hier')).toBeNull();
  });

  it('SPEC-035-01-SC05 / SPEC-035-01-SC06 — le résultat dit si une commande a été payée', () => {
    expect(recordedMessage({ receipt: receipt(), matchedPaymentId: 'p1' })).toBe(
      'Reçu enregistré : il a réglé une commande en attente.',
    );
    expect(recordedMessage({ receipt: receipt(), matchedPaymentId: null })).toContain(
      'il reste dans la liste',
    );
  });

  it('SPEC-035-01-SC07 — refus du serveur, sous le bon champ, en français', () => {
    expect(recordError(err(409, 'RECEIPT_ALREADY_RECORDED'))).toEqual({
      field: 'reference',
      message: 'Ce numéro de transaction est déjà enregistré pour cet opérateur.',
    });
    expect(recordError(err(404, 'PROVIDER_UNAVAILABLE'))).toEqual({
      field: 'provider',
      message: 'Cet opérateur n’est pas actif sur DJAFAT.',
    });
    expect(recordError(err(422, 'VALIDATION_ERROR', 'receivedAt is in the future.')).field).toBe(
      'receivedAt',
    );
    expect(recordError(err(422, 'VALIDATION_ERROR', 'Invalid sender phone.')).field).toBe('sender');
    expect(recordError(err(422, 'VALIDATION_ERROR', 'Invalid transaction number.')).field).toBe(
      'reference',
    );
    expect(recordError(err(0, 'NETWORK', NETWORK_MESSAGE)).message).toBe(NETWORK_MESSAGE);
    // Never the server's English words.
    expect(recordError(err(500, 'INTERNAL_ERROR', 'Internal server error')).message).toBe(
      'Le reçu n’a pas pu être enregistré : réessayez.',
    );
  });
});

describe('SPEC-035-02 — « Versement d’un livreur »', () => {
  const cash = (held: string, blocked = false) => ({
    held: xaf(held),
    ceiling: xaf('8000'),
    blocked,
  });

  it('SPEC-035-02-SC02 — seuls ceux qui ont des espèces, le plus chargé d’abord, « moins que ce reçu » signalé', () => {
    const holders = cashHolders(
      [
        { userId: 'a', person: { fullName: 'Achta', phone: '+23566000010' }, cash: cash('0') },
        { userId: 'b', person: { fullName: 'Brahim', phone: '+23566000011' }, cash: cash('2000') },
        {
          userId: 'c',
          person: { fullName: 'Chérif', phone: '+23566000012' },
          cash: cash('11000', true),
        },
        { userId: 'd', person: null, cash: null },
      ],
      xaf('4000'),
    );
    expect(holders.map((h) => [h.name, h.lessThanReceipt, h.blocked])).toEqual([
      ['Chérif', false, true],
      ['Brahim', true, false],
    ]);
    expect(holders[0]?.held.replace(/\s/g, ' ')).toBe('11 000 FCFA');
  });

  it('SPEC-035-02-SC01 — le message du succès dit ce qui reste', () => {
    expect(remittedMessage('Chérif', xaf('7000')).replace(/\s/g, ' ')).toBe(
      'Versement enregistré : Chérif a encore 7 000 FCFA sur lui.',
    );
  });

  it('SPEC-035-02-SC03 — refus du serveur en français ; un reçu déjà utilisé fait relire la liste', () => {
    expect(remitErrorMessage(err(409, 'REMITTANCE_EXCEEDS_CASH_HELD'))).toBe(
      'Ce livreur a moins d’espèces sur lui que ce reçu.',
    );
    expect(remitErrorMessage(err(409, 'PAYMENT_INVALID_STATE'))).toBe(
      'Ce reçu a déjà été utilisé.',
    );
    expect(remitErrorMessage(err(404, 'NOT_FOUND'))).toBe('Ce reçu n’existe plus.');
    expect(remitErrorRefreshes(err(409, 'PAYMENT_INVALID_STATE'))).toBe(true);
    expect(remitErrorRefreshes(err(409, 'REMITTANCE_EXCEEDS_CASH_HELD'))).toBe(false);
  });
});
