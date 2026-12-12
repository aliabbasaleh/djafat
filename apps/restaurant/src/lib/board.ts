import type { RestaurantOrderSummary } from '@djafat/sdk';

/**
 * FEAT-032 (SPEC-032-01, SPEC-032-03): the order board's rules, pure — the steps and their numbers, the tab
 * shown first, the action of a card, the time against the preparation time, the refusal's reasons. The
 * screens only present what these say.
 */

export type BoardStep = 'new' | 'prep' | 'ready' | 'road';

export interface BoardStepInfo {
  readonly key: BoardStep;
  readonly title: string;
  readonly statuses: readonly string[];
}

/** R1: the four steps, in this order. */
export const BOARD_STEPS: readonly BoardStepInfo[] = [
  { key: 'new', title: 'Nouvelles', statuses: ['placed'] },
  { key: 'prep', title: 'En préparation', statuses: ['confirmed', 'preparing'] },
  { key: 'ready', title: 'Prêtes', statuses: ['ready'] },
  {
    key: 'road',
    title: 'En livraison',
    statuses: ['courier_assigned', 'picked_up', 'on_the_way'],
  },
];

export function stepOf(status: string): BoardStep | null {
  return BOARD_STEPS.find((step) => step.statuses.includes(status))?.key ?? null;
}

export interface BoardColumn extends BoardStepInfo {
  readonly orders: readonly RestaurantOrderSummary[];
}

/** R1: each step with its orders, in the API's order (the oldest first). */
export function boardColumns(orders: readonly RestaurantOrderSummary[]): readonly BoardColumn[] {
  return BOARD_STEPS.map((step) => ({
    ...step,
    orders: orders.filter((order) => step.statuses.includes(order.status)),
  }));
}

/** The orders still waiting for an answer — what rings (SPEC-032-02 R2). */
export function newOrderIds(orders: readonly RestaurantOrderSummary[]): readonly string[] {
  return orders.filter((order) => order.status === 'placed').map((order) => order.id);
}

/** R2: « Nouvelles » when there are some, else « En préparation » when there are some, else « Nouvelles ». */
export function initialTab(orders: readonly RestaurantOrderSummary[]): BoardStep {
  if (orders.some((order) => stepOf(order.status) === 'new')) return 'new';
  if (orders.some((order) => stepOf(order.status) === 'prep')) return 'prep';
  return 'new';
}

/** « 1 commande », « 3 commandes » — what a screen reader hears for a tab's number. */
export function ordersCountLabel(count: number): string {
  return count === 1 ? '1 commande' : `${count} commandes`;
}

export type CardAction =
  | { readonly kind: 'answer'; readonly accept: 'Accepter'; readonly refuse: 'Refuser' }
  | { readonly kind: 'ready'; readonly label: 'Marquer prête' }
  | { readonly kind: 'wait'; readonly text: string };

/** R4: the action of a card, by the order's step. */
export function cardAction(status: string): CardAction | null {
  switch (stepOf(status)) {
    case 'new':
      return { kind: 'answer', accept: 'Accepter', refuse: 'Refuser' };
    case 'prep':
      return { kind: 'ready', label: 'Marquer prête' };
    case 'ready':
      return { kind: 'wait', text: 'En attente du livreur' };
    case 'road':
      return { kind: 'wait', text: 'Chez le livreur' };
    default:
      return null;
  }
}

/** When the order arrived (R5): `placedAt`, else `createdAt`. */
export function arrivedAt(order: Pick<RestaurantOrderSummary, 'placedAt' | 'createdAt'>): string {
  return order.placedAt ?? order.createdAt;
}

/** Whole minutes since `iso`; a time in the future (a clock ahead) counts as 0. */
export function minutesSince(iso: string, nowMs: number): number {
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return 0;
  return Math.max(0, Math.floor((nowMs - at) / 60_000));
}

export type PrepLevel = 'none' | 'ok' | 'soon' | 'late';

export interface PrepTimer {
  readonly text: string;
  readonly level: PrepLevel;
  /** « En retard de N min » when late. */
  readonly lateText: string | null;
}

/**
 * R5: « N / T min » — normal under 80 % of T, orange from 80 % of T to T included, red past T with « En
 * retard de N−T min ». Without a preparation time (0 or not read): « N min », no colour.
 */
export function prepTimer(elapsed: number, prepMin: number | null | undefined): PrepTimer {
  if (!prepMin || prepMin <= 0) return { text: `${elapsed} min`, level: 'none', lateText: null };
  const text = `${elapsed} / ${prepMin} min`;
  if (elapsed > prepMin) {
    return { text, level: 'late', lateText: `En retard de ${elapsed - prepMin} min` };
  }
  // 80 % of T, in whole numbers: 5N ≥ 4T.
  return { text, level: elapsed * 5 >= prepMin * 4 ? 'soon' : 'ok', lateText: null };
}

/** R6: « À l'instant » under a minute, then « Il y a N min ». */
export function ageText(elapsed: number): string {
  return elapsed < 1 ? 'À l’instant' : `Il y a ${elapsed} min`;
}

/** SPEC-032-03 R1: the four reasons, as they are sent. */
export const REFUSAL_REASONS = [
  'Plat épuisé',
  'Trop de commandes',
  'Fermeture bientôt',
  'Autre',
] as const;
export type RefusalChoice = (typeof REFUSAL_REASONS)[number];

/** `reject-order.schema.ts`: 500 characters at most. */
export const REFUSAL_MAX = 500;

export type RefusalField = 'choice' | 'other';
export interface RefusalValues {
  readonly choice: RefusalChoice | null;
  readonly other: string;
}

/** SPEC-032-03 R3: each field's message, or null (the FEAT-029 rule decides when it shows). */
export function refusalProblem(field: RefusalField, values: RefusalValues): string | null {
  if (field === 'choice') return values.choice ? null : 'Choisissez une raison.';
  if (values.choice !== 'Autre') return null;
  const text = values.other.trim();
  if (!text) return 'Précisez la raison.';
  if (text.length > REFUSAL_MAX) return `${REFUSAL_MAX} caractères au plus.`;
  return null;
}

export const REFUSAL_FIELDS: readonly RefusalField[] = ['choice', 'other'];

/** SPEC-032-03 R4: what is sent — the reason as written, or the text of « Autre » without its spaces. */
export function refusalReason(values: RefusalValues): string | null {
  if (REFUSAL_FIELDS.some((field) => refusalProblem(field, values) !== null)) return null;
  return values.choice === 'Autre' ? values.other.trim() : values.choice;
}

/**
 * SPEC-032-03 R1: « Refuser la commande DJF-… ? » — the number never breaks at its hyphen (a non-breaking hyphen)
 * and the question mark stays on its line (a narrow no-break space, as French writes it).
 */
export function refusalTitle(code: string): string {
  return `Refuser la commande ${code.replace(/-/g, '\u2011')}\u202f?`;
}
