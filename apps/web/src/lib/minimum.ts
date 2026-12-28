import { formatMoney } from './format';

/**
 * FEAT-041 (SPEC-041-03 point 2, R1, R2): the restaurant's minimum order. The server does not check
 * it yet (audit ORD-03, B-61), so the site holds « Commander » back below it (FEAT-041-Q07). Amounts
 * stay in minor units (`bigint`).
 */

export interface MinimumState {
  readonly minOrderMinor: bigint;
  readonly missingMinor: bigint;
  /** The part reached, 0 to 100 (for the progress bar). */
  readonly reachedPercent: number;
}

/**
 * What is missing for the minimum; `null` when nothing is: the subtotal reaches it, the restaurant
 * has none (`minOrder` 0, FEAT-041-Q16), or it cannot be read (R2: the site does not block on data
 * it does not have).
 */
export function minimumState(
  subtotalMinor: bigint,
  minOrderMinor: bigint | null | undefined,
): MinimumState | null {
  if (minOrderMinor === null || minOrderMinor === undefined || minOrderMinor <= 0n) return null;
  if (subtotalMinor >= minOrderMinor) return null;
  const reached = subtotalMinor <= 0n ? 0n : (subtotalMinor * 100n) / minOrderMinor;
  return {
    minOrderMinor,
    missingMinor: minOrderMinor - subtotalMinor,
    reachedPercent: Number(reached),
  };
}

export interface MinimumTexts {
  /** « Minimum de commande : 5 000 FCFA » */
  readonly label: string;
  /** « Plus que 500 FCFA pour le minimum. » */
  readonly hint: string;
  /** On the greyed « Commander »: « Il manque 500 FCFA » */
  readonly missing: string;
}

export function minimumTexts(state: MinimumState, currency: string): MinimumTexts {
  const money = (minor: bigint) => formatMoney({ minor: minor.toString(), currency });
  return {
    label: `Minimum de commande : ${money(state.minOrderMinor)}`,
    hint: `Plus que ${money(state.missingMinor)} pour le minimum.`,
    missing: `Il manque ${money(state.missingMinor)}`,
  };
}
