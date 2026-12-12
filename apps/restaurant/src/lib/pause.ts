import type { RestaurantAvailability } from '@djafat/sdk';
import type { AppShellStatus } from '@djafat/ui';

/**
 * FEAT-032 (SPEC-032-04): the pause, pure — what the console's frame shows (a switch or a word), what a press
 * does for the owner and for the team, and when the « Toujours en pause » reminder is due.
 */

export const PAUSE_REMINDER_MS = 30 * 60 * 1000;

export type PauseControl =
  | {
      readonly kind: 'switch';
      readonly on: boolean;
      readonly label: 'Ouvert' | 'En pause';
      readonly tone: 'success' | 'neutral';
    }
  | {
      readonly kind: 'text';
      readonly label: string;
      readonly tone: 'neutral';
      readonly href?: string;
    };

/** R1: a switch when the restaurant is open or paused; a word otherwise (closed by its hours, unavailable). */
export function pauseControl(availability: RestaurantAvailability): PauseControl {
  switch (availability) {
    case 'OPEN':
      return { kind: 'switch', on: true, label: 'Ouvert', tone: 'success' };
    case 'PAUSED':
      return { kind: 'switch', on: false, label: 'En pause', tone: 'neutral' };
    case 'CLOSED':
      return { kind: 'text', label: 'Fermé', tone: 'neutral', href: '/restaurant/hours' };
    default:
      return { kind: 'text', label: 'Indisponible', tone: 'neutral' };
  }
}

export const STAFF_CANNOT_PAUSE = 'Seul le propriétaire peut mettre le restaurant en pause.';

export type PausePress =
  | { readonly kind: 'ask' }
  | { readonly kind: 'reopen' }
  | { readonly kind: 'refuse'; readonly message: string };

/** R2, R3: the owner is asked before a pause and reopens with one press; the team is told it cannot. */
export function pressPause(on: boolean, isOwner: boolean): PausePress {
  if (!isOwner) return { kind: 'refuse', message: STAFF_CANNOT_PAUSE };
  return on ? { kind: 'ask' } : { kind: 'reopen' };
}

/** R2: the question before a pause. */
export function pauseQuestion(name: string): { readonly title: string; readonly text: string } {
  return {
    title: `Mettre ${name} en pause ?`,
    text: 'Les clients ne pourront plus commander chez vous jusqu’à ce que vous rouvriez. Les commandes déjà reçues restent sur le tableau.',
  };
}

export const PAUSE_FAILED = 'Le changement n’a pas pu être enregistré. Réessayez.';

/** R4: when this console saw the pause start, and when to ask « Toujours en pause » — kept on the device. */
export interface PauseMemory {
  readonly since: number;
  readonly remindAt: number;
}

/** R4: the start is the first moment this console sees the pause; it goes when the restaurant reopens. */
export function rememberPause(
  memory: PauseMemory | null,
  paused: boolean,
  now: number,
): PauseMemory | null {
  if (!paused) return null;
  return memory ?? { since: now, remindAt: now + PAUSE_REMINDER_MS };
}

/** R4: the owner's console asks once the time has come. */
export function reminderDue(memory: PauseMemory | null, now: number, isOwner: boolean): boolean {
  return isOwner && memory !== null && now >= memory.remindAt;
}

/** R4: « Rester en pause » asks again 30 minutes later. */
export function snoozeReminder(memory: PauseMemory, now: number): PauseMemory {
  return { since: memory.since, remindAt: now + PAUSE_REMINDER_MS };
}

/** R4: the reminder's words. */
export function reminderText(
  name: string,
  memory: PauseMemory,
  now: number,
): { readonly title: string; readonly text: string } {
  const minutes = Math.max(1, Math.floor((now - memory.since) / 60_000));
  return {
    title: 'Toujours en pause',
    text: `${name} est en pause depuis ${minutes} min : les clients ne peuvent pas commander.`,
  };
}

/** Where the memory lives on the device, one per restaurant. */
export function pauseMemoryKey(restaurantId: string): string {
  return `djafat.restaurant.pause.${restaurantId}`;
}

/** Reads the memory written by `pauseMemoryKey`; anything unreadable is no memory. */
export function parsePauseMemory(text: string | null): PauseMemory | null {
  if (!text) return null;
  try {
    const value = JSON.parse(text) as Partial<PauseMemory>;
    return typeof value.since === 'number' && typeof value.remindAt === 'number'
      ? { since: value.since, remindAt: value.remindAt }
      : null;
  } catch {
    return null;
  }
}

/**
 * R1, R3: the frame's state for the kit's `AppShell` — a switch when open or paused (unavailable for the team,
 * whose press is still received to say why), else the word, « Fermé » leading to the opening hours.
 */
export function pauseStatus(
  control: PauseControl,
  isOwner: boolean,
  onToggle: () => void,
): AppShellStatus {
  if (control.kind === 'switch') {
    return {
      label: control.label,
      tone: control.tone,
      toggle: { on: control.on, onToggle, ...(isOwner ? {} : { disabled: true }) },
    };
  }
  return {
    label: control.label,
    tone: control.tone,
    ...(control.href ? { href: control.href } : {}),
  };
}

export type PauseOutcome =
  | { readonly ok: true; readonly memory: PauseMemory | null }
  | { readonly ok: false; readonly notice: string };

/**
 * R2, R5: sends the change — paused, the console remembers when; refused, the message. Either way the state is
 * read again afterwards: the server's answer is what the switch shows.
 */
export async function applyPause(
  target: 'paused' | 'active',
  send: () => Promise<unknown>,
  nowMs: number,
): Promise<PauseOutcome> {
  try {
    await send();
    return { ok: true, memory: target === 'paused' ? rememberPause(null, true, nowMs) : null };
  } catch {
    return { ok: false, notice: PAUSE_FAILED };
  }
}
