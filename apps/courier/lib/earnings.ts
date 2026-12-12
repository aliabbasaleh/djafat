import type { CourierEarnings, CourierPayout } from '@djafat/sdk';
import { formatMoney } from './format';

/**
 * FEAT-033 (SPEC-033-06 R1-R3, R6): the Gains tab — two tiles, the balance line by line with what
 * each amount means, and whether the courier can withdraw. Pure; the amounts come from the server
 * and are only put in words.
 */

/** « Aucune course », « 1 course », « 9 courses ». */
export function courseCount(count: number): string {
  if (count === 0) return 'Aucune course';
  return `${count} course${count > 1 ? 's' : ''}`;
}

export interface EarningsTile {
  readonly label: "Aujourd'hui" | 'Cette semaine';
  readonly amount: string;
  readonly count: string;
  readonly note: string | null;
  /** Read in one go: « Aujourd'hui, 2 000 FCFA, 2 courses ». */
  readonly a11y: string;
}

export interface BalanceLine {
  readonly label: 'Gains disponibles' | 'Espèces à remettre' | 'À recevoir';
  readonly amount: string;
  readonly explanation: string;
}

/** FEAT-014: the server's minimum for a withdrawal, shown to explain the button. */
export const MIN_WITHDRAWAL_MINOR = 2000n;

export const WITHDRAWAL_NOTE =
  'Sur votre Mobile Money, dès 2 000 FCFA ; frais de l’opérateur à votre charge. Sinon, versement automatique chaque lundi, sans frais.';

export type Withdrawal =
  | {
      readonly kind: 'button';
      readonly label: 'Retirer maintenant';
      readonly enabled: boolean;
      readonly note: string;
    }
  | { readonly kind: 'pending'; readonly text: string }
  | null;

export interface EarningsView {
  readonly tiles: readonly [EarningsTile, EarningsTile];
  readonly balance: readonly BalanceLine[];
  /** « Remettez d'abord vos espèces à DJAFAT. » when the cash is more than the earnings. */
  readonly cashFirst: string | null;
  readonly withdrawal: Withdrawal;
}

function tile(
  label: EarningsTile['label'],
  period: { amount: CourierEarnings['today']['amount']; count: number },
  note: string | null,
): EarningsTile {
  const amount = formatMoney(period.amount);
  const count = courseCount(period.count);
  return { label, amount, count, note, a11y: `${label}, ${amount}, ${count}` };
}

export function earningsView(
  earnings: CourierEarnings,
  payouts: readonly CourierPayout[],
): EarningsView {
  const { available, cashHeld, net } = earnings.balance;
  const cash = BigInt(cashHeld.minor);
  const balance: BalanceLine[] = [
    {
      label: 'Gains disponibles',
      amount: formatMoney(available),
      explanation: 'Ce que vos courses vous ont rapporté.',
    },
  ];
  if (cash > 0n) {
    balance.push({
      label: 'Espèces à remettre',
      amount: formatMoney(cashHeld),
      explanation: "L'argent des clients encaissé à la porte, à remettre à DJAFAT.",
    });
  }
  balance.push({
    label: 'À recevoir',
    amount: formatMoney(net),
    explanation: 'Ce que DJAFAT vous verse : vos gains moins les espèces.',
  });
  const open = payouts.find((p) => p.status === 'requested');
  const toReceive = BigInt(net.minor);
  const withdrawal: Withdrawal = open
    ? { kind: 'pending', text: `Retrait de ${formatMoney(open.requested)} en préparation` }
    : toReceive > 0n
      ? {
          kind: 'button',
          label: 'Retirer maintenant',
          enabled: toReceive >= MIN_WITHDRAWAL_MINOR,
          note: WITHDRAWAL_NOTE,
        }
      : null;
  return {
    tiles: [
      tile("Aujourd'hui", earnings.today, null),
      tile('Cette semaine', earnings.week, 'Depuis lundi'),
    ],
    balance,
    cashFirst: cash > BigInt(available.minor) ? "Remettez d'abord vos espèces à DJAFAT." : null,
    withdrawal,
  };
}
