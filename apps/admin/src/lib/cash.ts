import { courierCashLevel, type CourierCashLevel, type CourierCashStatus } from '@djafat/sdk';
import { formatMoney } from './format';

/**
 * FEAT-035 (SPEC-035-03): the « Espèces » column of the Livreurs page — held / ceiling, the level
 * from the SDK's one rule, and what a screen reader hears beyond the colour. Pure.
 */
export interface CashCell {
  readonly text: string;
  readonly level: CourierCashLevel | 'unknown';
  /** Read by a screen reader after the amounts (never the colour alone, SPEC-035-03 R3). */
  readonly spoken: string | null;
}

/** `null`: the reading failed or was refused (R1) → « — ». */
export function cashCell(cash: CourierCashStatus | null): CashCell {
  if (!cash) return { text: '—', level: 'unknown', spoken: null };
  const level = courierCashLevel(cash);
  const ceilingSet = BigInt(cash.ceiling.minor) > 0n;
  // « 4 500 / 30 000 FCFA »: the currency once, after the ceiling.
  const text = ceilingSet
    ? `${formatMoney(cash.held).replace(/\s*FCFA$/, '')} / ${formatMoney(cash.ceiling)}`
    : formatMoney(cash.held);
  const spoken =
    level === 'blocked'
      ? 'bloqué, ne reçoit plus d’offres'
      : level === 'near'
        ? 'proche du plafond'
        : null;
  return { text, level, spoken };
}
