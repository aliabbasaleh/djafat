import { cashFillPercent, courierCashLevel, type CourierCashStatus } from '@djafat/sdk';
import { formatMoney } from './format';

/**
 * FEAT-035 (SPEC-035-04): the cash a courier holds, put in words for the Accueil and Gains. The
 * level comes from the SDK's one rule (`courierCashLevel`: « bloqué » from the server, « proche » from
 * 80 % of the ceiling); no number of DJAFAT's is given, none is readable by the courier (R5). Pure.
 */

/** R5. */
export const SEND_INSTRUCTION = 'Envoyez-les à DJAFAT par mobile money ; l’équipe les enregistre.';
export const BLOCKED_TITLE = 'Vous ne recevez plus d’offres';

/** R2 / FEAT-035-Q15: the Accueil reads the cash again every 60 s while it is shown. */
export const HOME_CASH_REFRESH_MS = 60_000;

export type HomeCashBanner =
  | {
      readonly kind: 'blocked';
      readonly title: typeof BLOCKED_TITLE;
      readonly text: string;
      readonly action: 'Voir mes gains';
    }
  | { readonly kind: 'near'; readonly text: string }
  | null;

const hasCeiling = (cash: CourierCashStatus) => BigInt(cash.ceiling.minor) > 0n;

/** SPEC-035-04 SC01–SC03: the band (blocked), the line (near), or nothing (below 80 %, no ceiling, no reading). */
export function homeCashBanner(cash: CourierCashStatus | null): HomeCashBanner {
  if (!cash) return null;
  const level = courierCashLevel(cash);
  const held = formatMoney(cash.held);
  if (level === 'blocked') {
    const ceiling = hasCeiling(cash) ? ` (plafond ${formatMoney(cash.ceiling)})` : '';
    return {
      kind: 'blocked',
      title: BLOCKED_TITLE,
      text: `Vous avez ${held} d’espèces sur vous${ceiling}. ${SEND_INSTRUCTION}`,
      action: 'Voir mes gains',
    };
  }
  if (level === 'near') {
    return {
      kind: 'near',
      text: `Bientôt au plafond d’espèces : ${held} sur ${formatMoney(cash.ceiling)}. Pensez à les envoyer à DJAFAT.`,
    };
  }
  return null;
}

export interface GainsCashCard {
  readonly title: 'Espèces sur vous';
  /** « Vous ne recevez plus d'offres » first when blocked. */
  readonly blockedLine: string | null;
  readonly amount: string;
  /** « Plafond : 8 000 FCFA »; null when no ceiling is set (the block is off). */
  readonly ceiling: string | null;
  /** 0–100, whole percent; null without a ceiling (no bar). */
  readonly percent: number | null;
  readonly tone: 'neutral' | 'warning' | 'danger';
  readonly instruction: string;
  /** What a screen reader hears for the bar: « 11 000 FCFA sur un plafond de 8 000 FCFA, bloqué ». */
  readonly a11y: string;
}

/** SPEC-035-04 SC04: the Gains card, when the courier holds cash or is blocked; null otherwise. */
export function gainsCashCard(cash: CourierCashStatus | null): GainsCashCard | null {
  if (!cash) return null;
  const level = courierCashLevel(cash);
  if (BigInt(cash.held.minor) <= 0n && level !== 'blocked') return null;
  const amount = formatMoney(cash.held);
  const ceiling = hasCeiling(cash) ? formatMoney(cash.ceiling) : null;
  return {
    title: 'Espèces sur vous',
    blockedLine: level === 'blocked' ? BLOCKED_TITLE : null,
    amount,
    ceiling: ceiling ? `Plafond : ${ceiling}` : null,
    percent: cashFillPercent(cash),
    tone: level === 'blocked' ? 'danger' : level === 'near' ? 'warning' : 'neutral',
    instruction: SEND_INSTRUCTION,
    a11y: `${amount}${ceiling ? ` sur un plafond de ${ceiling}` : ''}${level === 'blocked' ? ', bloqué' : ''}`,
  };
}
