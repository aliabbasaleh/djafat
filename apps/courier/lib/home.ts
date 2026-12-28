import { ApiClientError } from '@djafat/sdk';
import type { CourierEarnings, CourierProfile, CourierStatus, Delivery } from '@djafat/sdk';
import { formatMoney } from './format';
import { placeOf } from './tabs';

/**
 * FEAT-033 (SPEC-033-01): what the Accueil shows — the switch and its sentence, the wait, the two
 * tiles of the day, the delivery in progress first. Pure: the screen draws it.
 */

/**
 * R4 (FEAT-033-Q27): the delivery the courier is doing. One only offered (`courier_assigned`: the
 * server assigns it while the offer waits — `packages/core` delivery state machine) is not in
 * progress yet: the offer covers the screen until it is accepted.
 */
export function inProgress(active: readonly Delivery[]): Delivery | null {
  return active.find((d) => d.status !== 'courier_assigned') ?? null;
}

/**
 * FEAT-046 (SPEC-046-05 R1): a request that got no answer at all (the network), not a refusal of
 * the server: what was read before stays on screen.
 */
export function isNetworkCut(err: unknown): boolean {
  return err instanceof ApiClientError && err.code === 'NETWORK';
}

/**
 * SPEC-046-05 R1, SC01: a figure of the Accueil after its read failed (the day's tiles, the cash
 * held) — the last one read when no answer came at all, none (« — », no band) when the server
 * answered an error.
 */
export function afterFailedRead<T>(last: T | null, err: unknown): T | null {
  return isNetworkCut(err) ? last : null;
}

/**
 * SPEC-046-05 R1, R2, SC02: the state after a read of the courier's data failed. Without any
 * answer once the data was read, the last data stay (« prêt »); the first read without network,
 * or an error the server answered, is the error screen as before.
 */
export function stateAfterFailedRead<S extends 'loading' | 'ready' | 'error'>(
  current: S,
  err: unknown,
): S | 'error' {
  return current === 'ready' && isNetworkCut(err) ? current : 'error';
}

/**
 * FEAT-033-Q29: the phone's position is reported while the courier is online AND while the server
 * holds them `busy` — during a delivery, and while an offer waits (the dispatcher marks the
 * courier `busy` as it offers, `apps/worker/src/processors/dispatch.processor.ts`). Stopping it
 * there would leave a courier with a stale position out of dispatch once the offer ends.
 */
export function reportsPosition(status: CourierStatus | undefined): boolean {
  return status === 'online' || status === 'busy';
}

export interface HomeView {
  /** The switch's state in words (R1): on for « En ligne », including during a delivery. */
  readonly switchOn: boolean;
  readonly switchLabel: 'En ligne' | 'Hors ligne';
  /** Off during a delivery (R4) and for a suspended account (R5). */
  readonly switchEnabled: boolean;
  /** Why the switch does not move, under it. */
  readonly switchNote: string | null;
  /** R2: the wait (online) or what to do (offline); none during a delivery or suspended. */
  readonly waiting: { readonly title: string | null; readonly text: string } | null;
  /** R3: « — » when the day could not be read. */
  readonly tiles: {
    readonly count: { readonly label: "Courses aujourd'hui"; readonly value: string };
    readonly amount: { readonly label: "Gains aujourd'hui"; readonly value: string };
  };
  /** R4: the delivery in progress, before everything else. */
  readonly delivery: {
    readonly title: 'Livraison en cours';
    readonly route: string;
    readonly action: 'Reprendre la course';
  } | null;
}

export function homeView(
  profile: CourierProfile,
  activeDelivery: Delivery | null,
  today: CourierEarnings['today'] | null,
): HomeView {
  const suspended = profile.status === 'suspended';
  const on = !suspended && (profile.status !== 'offline' || activeDelivery !== null);
  const tiles = {
    count: { label: "Courses aujourd'hui" as const, value: today ? String(today.count) : '—' },
    amount: { label: "Gains aujourd'hui" as const, value: today ? formatMoney(today.amount) : '—' },
  };
  if (activeDelivery) {
    const place = placeOf(activeDelivery.context);
    const restaurant = activeDelivery.context?.restaurantName ?? '';
    return {
      switchOn: true,
      switchLabel: 'En ligne',
      switchEnabled: false,
      switchNote: 'Terminez la livraison pour passer hors ligne.',
      waiting: null,
      tiles,
      delivery: {
        title: 'Livraison en cours',
        route: place ? `${restaurant} → ${place}` : restaurant,
        action: 'Reprendre la course',
      },
    };
  }
  // R4: the server holds the courier `busy` while an offer waits (the offer covers this screen)
  // and for a few seconds after it ends unanswered, until its sweep: the switch waits too.
  if (profile.status === 'busy') {
    return {
      switchOn: true,
      switchLabel: 'En ligne',
      switchEnabled: false,
      switchNote: 'La dernière offre se termine : patientez quelques secondes.',
      waiting: null,
      tiles,
      delivery: null,
    };
  }
  if (suspended) {
    return {
      switchOn: false,
      switchLabel: 'Hors ligne',
      switchEnabled: false,
      switchNote: 'Compte suspendu : contactez DJAFAT.',
      waiting: null,
      tiles,
      delivery: null,
    };
  }
  return {
    switchOn: on,
    switchLabel: on ? 'En ligne' : 'Hors ligne',
    switchEnabled: true,
    switchNote: null,
    waiting: on
      ? {
          title: 'En attente de commandes',
          // FEAT-046 (SPEC-046-04 R5): the app keeps the screen on itself while online.
          text: "L'écran reste allumé tant que vous êtes en ligne : l'application sonne quand une course arrive.",
        }
      : { title: null, text: 'Passez en ligne pour recevoir des courses.' },
    tiles,
    delivery: null,
  };
}

/** R1: the tap asks for the other state than the one the switch shows. */
export function switchTarget(view: Pick<HomeView, 'switchOn'>): 'online' | 'offline' {
  return view.switchOn ? 'offline' : 'online';
}
