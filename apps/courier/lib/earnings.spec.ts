import { describe, expect, it } from 'vitest';
import type { CourierEarnings, CourierPayout } from '@djafat/sdk';
import { formatMoney } from './format';
import { courseCount, earningsView, WITHDRAWAL_NOTE } from './earnings';

// FEAT-033 — docs/features/FEAT-033-application-livreur (SPEC-033-06: Gains).

const xaf = (minor: string) => ({ minor, currency: 'XAF' });

function earnings(over: Partial<CourierEarnings> = {}): CourierEarnings {
  return {
    today: { amount: xaf('2000'), count: 2 },
    week: { amount: xaf('9000'), count: 9, since: '2026-12-06T23:00:00.000Z' },
    items: [],
    balance: { available: xaf('5000'), cashHeld: xaf('0'), net: xaf('5000') },
    ...over,
  };
}

const payout = (status: CourierPayout['status'], minor: string): CourierPayout => ({
  id: 'p1',
  kind: 'on_demand',
  status,
  feePayer: 'courier',
  requested: xaf(minor),
  received: null,
  airtelFee: null,
  transactionRef: null,
  requestedAt: '2026-12-12T09:00:00.000Z',
  sentAt: null,
});

describe('SPEC-033-06 — Gains', () => {
  it('SPEC-033-06-SC01 — « Aujourd’hui » 2 000 FCFA, 2 courses ; « Cette semaine » 9 000 FCFA, 9 courses ; puis « Aucune course »', () => {
    const [day, week] = earningsView(earnings(), []).tiles;
    expect([day.label, day.amount, day.count]).toEqual([
      "Aujourd'hui",
      formatMoney(xaf('2000')),
      '2 courses',
    ]);
    expect(day.amount).toMatch(/^2\s000\sFCFA$/u);
    expect([week.label, week.amount, week.count, week.note]).toEqual([
      'Cette semaine',
      formatMoney(xaf('9000')),
      '9 courses',
      'Depuis lundi',
    ]);
    expect(day.a11y).toBe(`Aujourd'hui, ${formatMoney(xaf('2000'))}, 2 courses`);
    const none = earningsView(earnings({ today: { amount: xaf('0'), count: 0 } }), []).tiles[0];
    expect(none.count).toBe('Aucune course');
    expect([courseCount(0), courseCount(1), courseCount(9)]).toEqual([
      'Aucune course',
      '1 course',
      '9 courses',
    ]);
  });

  it('SPEC-033-06-SC02 — les espèces à remettre : trois lignes expliquées, « Remettez d’abord vos espèces à DJAFAT. », pas de retrait', () => {
    const view = earningsView(
      earnings({ balance: { available: xaf('7000'), cashHeld: xaf('30000'), net: xaf('0') } }),
      [],
    );
    expect(view.balance).toEqual([
      {
        label: 'Gains disponibles',
        amount: formatMoney(xaf('7000')),
        explanation: 'Ce que vos courses vous ont rapporté.',
      },
      {
        label: 'Espèces à remettre',
        amount: formatMoney(xaf('30000')),
        explanation: "L'argent des clients encaissé à la porte, à remettre à DJAFAT.",
      },
      {
        label: 'À recevoir',
        amount: formatMoney(xaf('0')),
        explanation: 'Ce que DJAFAT vous verse : vos gains moins les espèces.',
      },
    ]);
    expect(view.cashFirst).toBe("Remettez d'abord vos espèces à DJAFAT.");
    expect(view.withdrawal).toBeNull();
    // no cash held: no cash line, nothing to hand over first
    const clear = earningsView(earnings(), []);
    expect(clear.balance.map((line) => line.label)).toEqual(['Gains disponibles', 'À recevoir']);
    expect(clear.cashFirst).toBeNull();
  });

  it('SPEC-033-06-SC03 — « Retirer maintenant » actif, puis inactif sous 2 000 FCFA ; un retrait demandé : « Retrait de 4 000 FCFA en préparation »', () => {
    expect(earningsView(earnings(), []).withdrawal).toEqual({
      kind: 'button',
      label: 'Retirer maintenant',
      enabled: true,
      note: WITHDRAWAL_NOTE,
    });
    expect(WITHDRAWAL_NOTE).toContain('dès 2 000 FCFA');
    const small = earnings({
      balance: { available: xaf('1500'), cashHeld: xaf('0'), net: xaf('1500') },
    });
    expect(earningsView(small, []).withdrawal).toMatchObject({ kind: 'button', enabled: false });
    expect(earningsView(earnings(), [payout('sent', '3000')]).withdrawal?.kind).toBe('button');
    expect(earningsView(earnings(), [payout('requested', '4000')]).withdrawal).toEqual({
      kind: 'pending',
      text: `Retrait de ${formatMoney(xaf('4000'))} en préparation`,
    });
  });
});
