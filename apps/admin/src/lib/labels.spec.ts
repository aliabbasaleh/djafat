import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_STATUS,
  COURIER_STATUS,
  LEDGER_ACCOUNT,
  PAYMENT_PROVIDER,
  PAYOUT_STATUS,
  RESTAURANT_STATUS,
  SETTLEMENT_STATUS,
  courierName,
  wordsOf,
} from './labels';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-05: words, not codes; names, not IDs).

describe('SPEC-034-05 — les autres pages à neuf', () => {
  it('SPEC-034-05-SC01 — les mots de chaque code', () => {
    expect(ACCOUNT_STATUS).toMatchObject({
      active: 'Actif',
      suspended: 'Suspendu',
      blocked: 'Bloqué',
    });
    expect(COURIER_STATUS).toEqual({
      online: 'En ligne',
      offline: 'Hors ligne',
      busy: 'En course',
      suspended: 'Suspendu',
    });
    expect(RESTAURANT_STATUS).toMatchObject({ active: 'Ouvert', paused: 'En pause' });
    expect(PAYOUT_STATUS).toEqual({
      requested: 'En préparation',
      sent: 'Envoyé',
      cancelled: 'Annulé',
    });
    expect(PAYMENT_PROVIDER).toMatchObject({
      cash: 'Espèces',
      airtel_money: 'Airtel Money',
      tigo_cash: 'Tigo Cash',
      moov_money: 'Moov Money',
      mock: 'Paiement d’essai',
    });
    expect(wordsOf(LEDGER_ACCOUNT, 'DJAFAT_REVENUE')).toBe('Revenus DJAFAT');
    // a settlement's state, in words too (`settlements.service.ts`)
    expect(SETTLEMENT_STATUS).toEqual({
      pending: 'En attente',
      reconciled: 'Rapproché',
      discrepancy: 'Écart à vérifier',
    });
    // every account of the ledger has a name (apps/api/prisma/reference-data.ts)
    expect(Object.keys(LEDGER_ACCOUNT).sort()).toEqual([
      'COURIER_FEE_POOL',
      'CUSTOMER_CLEARING',
      'DJAFAT_BANK',
      'DJAFAT_REVENUE',
      'PROMO_EXPENSE',
      'PSP_CLEARING',
      'PSP_FEE_EXPENSE',
      'REFUNDS_PAYABLE',
    ]);
    // a code the server adds later: shown as it is, rather than nothing
    expect(wordsOf(COURIER_STATUS, 'resting')).toBe('resting');
  });

  it('SPEC-034-05-SC02 — un livreur par son nom et son numéro ; illisible, « Livreur » et le début de l’identifiant', () => {
    expect(
      courierName('54ca897d-28b0-4200-9829-40d54182c06a', {
        fullName: 'Livreur Test',
        phone: '+23566000002',
      }),
    ).toEqual({ name: 'Livreur Test', phone: '+23566000002' });
    expect(courierName('54ca897d-28b0-4200-9829-40d54182c06a', null)).toEqual({
      name: 'Livreur 54ca897d',
      phone: null,
    });
    expect(courierName('x', { fullName: '  ', phone: '+23566000009' }).name).toBe('Livreur');
  });
});
