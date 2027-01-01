import { describe, expect, it } from 'vitest';
import type { Delivery } from '@djafat/sdk';
import { collectOf } from './collect';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-01: the cash at the door).

const flat = (s: string | null | undefined) => s?.replace(/\s/g, ' ');
const delivery = (context: Partial<NonNullable<Delivery['context']>> | undefined) =>
  ({
    context: context && {
      amountToCollect: null,
      doorTransferDeclared: false,
      courierFeeInPool: false,
      ...context,
    },
  }) as unknown as Pick<Delivery, 'context'>;

describe('SPEC-051-01 — le montant à encaisser chez le client (F-53)', () => {
  it('SPEC-051-01-SC01 — payé à la livraison : le montant du serveur, à prendre avant de donner la commande', () => {
    const cash = delivery({ amountToCollect: { minor: '7500', currency: 'XAF' } });
    const atDoor = collectOf(cash, false)!;
    expect([atDoor.kind, atDoor.title, flat(atDoor.amount)]).toEqual([
      'cash',
      'À encaisser en espèces',
      '7 500 FCFA',
    ]);
    expect(atDoor.note).toBe('Prenez l’argent avant de donner la commande.');
    const before = collectOf(cash, true)!;
    expect([before.title, flat(before.amount)]).toEqual([
      'À encaisser chez le client',
      '7 500 FCFA',
    ]);
  });

  it('SPEC-051-01-SC02 — payé d’avance : rien à encaisser', () => {
    const paid = collectOf(delivery({ courierFeeInPool: true }), false)!;
    expect([paid.kind, paid.title, paid.amount, paid.callDjafat]).toEqual([
      'paid',
      'Déjà payé',
      null,
      false,
    ]);
  });

  it('SPEC-051-01-SC03 — transfert annoncé à la porte : pas d’espèces, et jamais « Déjà payé »', () => {
    const declared = collectOf(delivery({ doorTransferDeclared: true }), false)!;
    expect(declared.kind).toBe('declared');
    expect(declared.title).not.toMatch(/payé$/i);
    expect(declared.note).toContain('n’encaissez pas d’espèces');
    expect(declared.callDjafat).toBe(true);
  });

  it('SPEC-051-01-SC04 — aucun montant sans raison : « à vérifier » à la porte, jamais « rien à encaisser »', () => {
    for (const unclear of [delivery({}), delivery(undefined)]) {
      const atDoor = collectOf(unclear, false)!;
      expect([atDoor.kind, atDoor.callDjafat]).toEqual(['unknown', true]);
      expect(atDoor.note).toContain('Appelez DJAFAT avant de donner la commande');
      expect(collectOf(unclear, true)).toBeNull();
    }
  });
});
