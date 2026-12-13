import type { MoneyJson } from '@djafat/types';

/**
 * FEAT-010 (SPEC-010-03) / FEAT-035 (SPEC-035-03 R2, SPEC-035-04 R1): the cash a courier holds,
 * the ceiling set by DJAFAT, and whether dispatch skips them — as the server sends it
 * (`GET /couriers/me/cash`, `GET /deliveries/couriers/:courierId/cash`).
 */
export interface CourierCashStatus {
  readonly held: MoneyJson;
  readonly ceiling: MoneyJson;
  /** Decided by the server (`couriers.cash_blocked_at`); never recomputed by a screen. */
  readonly blocked: boolean;
}

/** `near`: from 80 % of the ceiling (FEAT-035-Q08); `blocked`: the server says so. */
export type CourierCashLevel = 'ok' | 'near' | 'blocked';

/** FEAT-035-Q08: the courier is warned from 80 % of the ceiling. */
export const CASH_NEAR_PERCENT = 80n;

/**
 * The one rule every screen uses (FEAT-035-Q10), in whole minor units: `blocked` comes from the
 * server; otherwise `near` when a ceiling is set and `held × 100 ≥ ceiling × 80`. A ceiling of 0
 * switches the block off (`cash-ceiling.ts` on the server), so it is never `near`.
 */
export function courierCashLevel(status: CourierCashStatus): CourierCashLevel {
  if (status.blocked) return 'blocked';
  const ceiling = BigInt(status.ceiling.minor);
  if (ceiling <= 0n) return 'ok';
  return BigInt(status.held.minor) * 100n >= ceiling * CASH_NEAR_PERCENT ? 'near' : 'ok';
}

/** How full the bar is, 0 to 100 (whole percent, rounded down); null when no ceiling is set. */
export function cashFillPercent(status: CourierCashStatus): number | null {
  const ceiling = BigInt(status.ceiling.minor);
  if (ceiling <= 0n) return null;
  const held = BigInt(status.held.minor);
  const capped = held < 0n ? 0n : held > ceiling ? ceiling : held;
  return Number((capped * 100n) / ceiling);
}
