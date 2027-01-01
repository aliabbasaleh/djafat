import { ApiClientError, type Delivery, type DeliveryStatus } from '@djafat/sdk';
import { collectOf, type Collect } from './collect';
import { formatMoney } from './format';

/**
 * FEAT-033 (SPEC-033-04): the delivery one step at a time — which step, the stop in progress, its
 * buttons, the one big action. Pure, except the arrivals the phone keeps (R2, FEAT-033-Q14).
 */

export type StepNumber = 1 | 2 | 3 | 4;

export const STEP_TITLES: Readonly<Record<StepNumber, string>> = {
  1: 'Aller au restaurant',
  2: 'Récupérer la commande',
  3: 'Aller chez le client',
  4: 'Remettre la commande',
};

/** The arrivals the server does not know (R2): kept by the phone for each delivery. */
export interface Arrivals {
  readonly restaurant: boolean;
  readonly customer: boolean;
}

export const NO_ARRIVAL: Arrivals = { restaurant: false, customer: false };

/** Accepted, not collected yet. `courier_assigned` is only offered: not running (FEAT-033-Q27). */
const BEFORE_PICKUP: readonly DeliveryStatus[] = ['courier_accepted'];
const AFTER_PICKUP: readonly DeliveryStatus[] = ['picked_up', 'on_the_way'];

/** R2: the step from the server's status and the arrivals; null when the delivery is not running. */
export function stepOf(status: DeliveryStatus, arrivals: Arrivals): StepNumber | null {
  if (BEFORE_PICKUP.includes(status)) return arrivals.restaurant ? 2 : 1;
  if (status === 'pickup_in_progress') return 2;
  if (AFTER_PICKUP.includes(status)) return arrivals.customer ? 4 : 3;
  return null;
}

export type StepAction =
  | { readonly kind: 'arrive-restaurant'; readonly label: 'Je suis au restaurant' }
  | { readonly kind: 'pickup'; readonly label: 'Commande récupérée' }
  | { readonly kind: 'arrive-customer'; readonly label: 'Je suis arrivé' }
  | { readonly kind: 'code'; readonly label: 'Confirmer la livraison' };

const ACTIONS: Readonly<Record<StepNumber, StepAction>> = {
  1: { kind: 'arrive-restaurant', label: 'Je suis au restaurant' },
  2: { kind: 'pickup', label: 'Commande récupérée' },
  3: { kind: 'arrive-customer', label: 'Je suis arrivé' },
  4: { kind: 'code', label: 'Confirmer la livraison' },
};

export interface StepView {
  readonly step: StepNumber;
  /** « Étape 2 sur 4 ». */
  readonly progress: string;
  readonly title: string;
  /** What a screen reader says for the bar: « Étape 2 sur 4, Récupérer la commande ». */
  readonly label: string;
  /** R3: the stop in progress — the restaurant at steps 1-2, the customer at steps 3-4. */
  readonly stop: {
    readonly kind: 'restaurant' | 'customer';
    readonly name: string;
    readonly address: string | null;
    readonly phone: string | null;
    readonly callLabel: 'Appeler le restaurant' | 'Appeler le client';
  };
  readonly doorHint: string | null;
  /** « Écouter la note du client » at the customer's when they left one, else null. */
  readonly voiceNote: 'Écouter la note du client' | null;
  /** « Nouveau client — appelez-le avant de partir » at steps 1-2, else null. */
  readonly newCustomer: string | null;
  /** FEAT-051 (SPEC-051-01): the money at the customer's door, above the one big action. */
  readonly collect: Collect | null;
  readonly fee: string;
  readonly action: StepAction;
}

export function stepView(delivery: Delivery, arrivals: Arrivals): StepView | null {
  const step = stepOf(delivery.status, arrivals);
  if (step === null) return null;
  const context = delivery.context;
  const atRestaurant = step <= 2;
  return {
    step,
    progress: `Étape ${step} sur 4`,
    title: STEP_TITLES[step],
    label: `Étape ${step} sur 4, ${STEP_TITLES[step]}`,
    stop: atRestaurant
      ? {
          kind: 'restaurant',
          name: context?.restaurantName ?? 'Restaurant',
          address: context?.restaurantAddress ?? null,
          phone: context?.restaurantPhone ?? null,
          callLabel: 'Appeler le restaurant',
        }
      : {
          kind: 'customer',
          name: context?.dropoffLabel ?? 'Client',
          address: context?.dropoffAddress ?? null,
          phone: context?.dropoffPhone ?? null,
          callLabel: 'Appeler le client',
        },
    doorHint: atRestaurant ? null : (context?.dropoffDoorHint ?? null),
    voiceNote:
      !atRestaurant && context?.dropoffHasVoiceNote === true ? 'Écouter la note du client' : null,
    newCustomer:
      atRestaurant && context?.customerIsNew === true
        ? 'Nouveau client — appelez-le avant de partir'
        : null,
    collect: collectOf(delivery, atRestaurant),
    fee: formatMoney(delivery.courierFee),
    action: ACTIONS[step],
  };
}

/** FEAT-051 (SPEC-051-02 R2): the refusals only DJAFAT can lift — « Appeler DJAFAT » is beside them. */
export function needsDjafat(err: unknown): boolean {
  return err instanceof ApiClientError && err.code === 'PROOF_RATE_LIMITED';
}

/** R4: what a refused code says — the courier stays on the step. */
export const WRONG_CODE = 'Code invalide — vérifiez-le auprès du client.';

/**
 * R4 « Erreurs »: what a failed « Confirmer la livraison » says — only a refused code is « Code
 * invalide »; too many wrong codes, no network or another refusal say what they are.
 */
export function deliverErrorMessage(err: unknown): string {
  if (err instanceof ApiClientError) {
    if (err.code === 'INVALID_PROOF') return WRONG_CODE;
    if (err.code === 'PROOF_RATE_LIMITED') {
      return 'Trop de codes faux : appelez DJAFAT pour terminer la livraison.';
    }
    if (err.code === 'NETWORK') return 'Pas de connexion : réessayez.';
  }
  return 'La livraison n’a pas pu être confirmée : réessayez.';
}

/** R4: « Confirmer la livraison » is active once the four digits are there. */
export function codeComplete(code: string): boolean {
  return /^\d{4}$/.test(code);
}

/** R2: the arrivals kept while the app stays open — no storage added (FEAT-033-Q14). */
const kept = new Map<string, Arrivals>();

export function arrivalsOf(deliveryId: string): Arrivals {
  return kept.get(deliveryId) ?? NO_ARRIVAL;
}

export function rememberArrival(deliveryId: string, where: 'restaurant' | 'customer'): Arrivals {
  const next = { ...arrivalsOf(deliveryId), [where]: true };
  kept.set(deliveryId, next);
  return next;
}
