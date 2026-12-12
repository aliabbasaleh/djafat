import type { RestaurantHoursWindow } from '@djafat/sdk';

/**
 * FEAT-032 (SPEC-032-06): the opening hours, pure — the server's slots grouped by day (Monday first), a slot
 * added or removed, a day copied to the others, the slots checked, and what is sent back.
 */

/** R1: Monday to Sunday; the API counts 0 = Sunday (`restaurant-hours.schema.ts`). */
export const DAY_ORDER: readonly number[] = [1, 2, 3, 4, 5, 6, 0];

const DAY_NAMES: Readonly<Record<number, string>> = {
  0: 'Dimanche',
  1: 'Lundi',
  2: 'Mardi',
  3: 'Mercredi',
  4: 'Jeudi',
  5: 'Vendredi',
  6: 'Samedi',
};

export function dayName(weekday: number): string {
  return DAY_NAMES[weekday] ?? '';
}

export interface Slot {
  readonly opens: number;
  readonly closes: number;
}

export interface Day {
  readonly weekday: number;
  readonly open: boolean;
  readonly slots: readonly Slot[];
}

/** FEAT-032-Q20: three slots a day at most — seven days of three are the server's 21. */
export const MAX_SLOTS_PER_DAY = 3;
const LAST_MINUTE = 1439;
/** R2: the slot a day gets when it opens. */
export const FIRST_SLOT: Slot = { opens: 11 * 60, closes: 22 * 60 };

/** R1: the server's windows, by day, each day's slots in order. */
export function daysFromWindows(windows: readonly RestaurantHoursWindow[]): readonly Day[] {
  return DAY_ORDER.map((weekday) => {
    const slots = windows
      .filter((w) => w.weekday === weekday)
      .map((w) => ({ opens: w.opensMinutes, closes: w.closesMinutes }))
      .sort((a, b) => a.opens - b.opens);
    return { weekday, open: slots.length > 0, slots };
  });
}

/** R5: every slot of every open day, as the API takes them. */
export function windowsFromDays(days: readonly Day[]): readonly RestaurantHoursWindow[] {
  return days.flatMap((day) =>
    day.open
      ? day.slots.map((slot) => ({
          weekday: day.weekday,
          opensMinutes: slot.opens,
          closesMinutes: slot.closes,
        }))
      : [],
  );
}

/** R2: a day that opens gets a slot from 11:00 to 22:00 (or keeps the slots it had). */
export function openDay(day: Day): Day {
  return { ...day, open: true, slots: day.slots.length > 0 ? day.slots : [FIRST_SLOT] };
}

export function closeDay(day: Day): Day {
  return { ...day, open: false };
}

/** R2: a slot one hour after the last one ends, three hours long, never past 23:59; three at most. */
export function addSlot(day: Day): Day {
  if (day.slots.length >= MAX_SLOTS_PER_DAY) return day;
  const last = day.slots[day.slots.length - 1];
  if (!last) return { ...day, open: true, slots: [FIRST_SLOT] };
  const opens = Math.min(last.closes + 60, LAST_MINUTE - 1);
  const closes = Math.min(opens + 180, LAST_MINUTE);
  return { ...day, slots: [...day.slots, { opens, closes }] };
}

export function removeSlot(day: Day, index: number): Day {
  return { ...day, slots: day.slots.filter((_, i) => i !== index) };
}

export function updateSlot(day: Day, index: number, patch: Partial<Slot>): Day {
  return {
    ...day,
    slots: day.slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)),
  };
}

/** R3: one day's slots (or « Fermé ») replace those of the six others. */
export function copyDayToAll(days: readonly Day[], weekday: number): readonly Day[] {
  const source = days.find((day) => day.weekday === weekday);
  if (!source) return days;
  return days.map((day) =>
    day.weekday === weekday ? day : { ...day, open: source.open, slots: [...source.slots] },
  );
}

export interface DayProblems {
  /** The day's own message (« Ajoutez une plage ou fermez ce jour. »). */
  readonly day: string | null;
  /** One message per slot, or null. */
  readonly slots: readonly (string | null)[];
}

/**
 * R4 (v2, FEAT-032-Q08): what a slot is, as the server reads it (`restaurant-availability.ts`) — a slot whose end
 * comes before its start runs past midnight (« 18:00 à 02:00, lendemain »); the same start and end mean the whole
 * day.
 */
export type SlotKind = 'day' | 'night' | 'all-day';

export function slotKind(slot: Slot): SlotKind {
  if (slot.closes === slot.opens) return 'all-day';
  return slot.closes < slot.opens ? 'night' : 'day';
}

/** The minutes a slot takes in its own day: a night slot runs to midnight, the rest is the next morning. */
function sameDaySpan(slot: Slot): readonly [number, number] {
  const kind = slotKind(slot);
  if (kind === 'all-day') return [0, 1440];
  return kind === 'night' ? [slot.opens, 1440] : [slot.opens, slot.closes];
}

/** R4: an open day needs a slot; the slots of a day do not overlap (a night slot takes the end of its day). */
export function dayProblems(day: Day): DayProblems {
  if (!day.open) return { day: null, slots: day.slots.map(() => null) };
  return {
    day: day.slots.length === 0 ? 'Ajoutez une plage ou fermez ce jour.' : null,
    slots: day.slots.map((slot, index) => {
      const [start, end] = sameDaySpan(slot);
      const overlaps = day.slots.some((other, j) => {
        if (j >= index) return false;
        const [otherStart, otherEnd] = sameDaySpan(other);
        return start < otherEnd && otherStart < end;
      });
      return overlaps ? 'Cette plage chevauche une autre plage du même jour.' : null;
    }),
  };
}

/**
 * R1, R2 (v2): « Ajouter une plage » is offered when the slot it adds fits — it starts an hour after the last one
 * ends, the same day, and the checks would accept it. Nothing after a night or whole-day slot, nor when an hour
 * after the end is past 23:58.
 */
export function canAddSlot(day: Day): boolean {
  if (!day.open || day.slots.length >= MAX_SLOTS_PER_DAY) return false;
  const last = day.slots[day.slots.length - 1];
  if (last && (slotKind(last) !== 'day' || last.closes + 60 > LAST_MINUTE - 1)) return false;
  const next = addSlot(day);
  return dayProblems(next).slots[next.slots.length - 1] === null;
}

/** R4: how many messages the week has (the « N points à corriger » of FEAT-029). */
export function weekProblemCount(days: readonly Day[]): number {
  return days.reduce((count, day) => {
    const problems = dayProblems(day);
    return count + (problems.day ? 1 : 0) + problems.slots.filter((s) => s !== null).length;
  }, 0);
}

/** R7: « Heure de N'Djamena ». */
export function cityTimeLabel(timeZone: string): string {
  const city =
    timeZone === 'Africa/Ndjamena' ? 'N’Djamena' : (timeZone.split('/').pop() ?? timeZone);
  return `Heure de ${city.replace(/_/g, ' ')}`;
}

/** R4: the fields the page checks, in the screen's order — `day:<weekday>`, then its `slot:<weekday>:<index>`. */
export function hoursFields(days: readonly Day[]): readonly string[] {
  return days.flatMap((day) => [
    `day:${day.weekday}`,
    ...day.slots.map((_, index) => `slot:${day.weekday}:${index}`),
  ]);
}

/** R4: the message of one field of `hoursFields`, or null. */
export function hoursProblem(field: string, days: readonly Day[]): string | null {
  const [scope, weekday, index] = field.split(':');
  const day = days.find((item) => String(item.weekday) === weekday);
  if (!day) return null;
  const problems = dayProblems(day);
  if (scope === 'day') return problems.day;
  return scope === 'slot' ? (problems.slots[Number(index)] ?? null) : null;
}

/** R4: what a message of « N points à corriger » is about — « Mardi », « Lundi, plage 2 ». */
export function hoursFieldLabel(field: string): string {
  const [scope, weekday, index] = field.split(':');
  const name = dayName(Number(weekday));
  return scope === 'slot' ? `${name}, plage ${Number(index) + 1}` : name;
}
