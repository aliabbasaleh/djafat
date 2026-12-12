import { describe, expect, it } from 'vitest';
import {
  addSlot,
  canAddSlot,
  cityTimeLabel,
  copyDayToAll,
  dayName,
  dayProblems,
  daysFromWindows,
  hoursFieldLabel,
  hoursFields,
  hoursProblem,
  openDay,
  removeSlot,
  slotKind,
  weekProblemCount,
  windowsFromDays,
  type Day,
} from './hours';

const h = (hhmm: string) => {
  const [hh, mm] = hhmm.split(':').map(Number) as [number, number];
  return hh * 60 + mm;
};
const slot = (a: string, b: string) => ({ opens: h(a), closes: h(b) });
const day = (weekday: number, slots: { opens: number; closes: number }[], open = true): Day => ({
  weekday,
  open,
  slots,
});

describe('SPEC-032-06 — les horaires', () => {
  it('SPEC-032-06-SC01 — lundi deux plages, dans l’ordre ; dimanche fermé ; lundi d’abord', () => {
    const days = daysFromWindows([
      { weekday: 1, opensMinutes: h('18:00'), closesMinutes: h('22:30') },
      { weekday: 1, opensMinutes: h('11:00'), closesMinutes: h('14:30') },
    ]);
    expect(days.map((d) => dayName(d.weekday))).toEqual([
      'Lundi',
      'Mardi',
      'Mercredi',
      'Jeudi',
      'Vendredi',
      'Samedi',
      'Dimanche',
    ]);
    expect(days[0]).toEqual(day(1, [slot('11:00', '14:30'), slot('18:00', '22:30')]));
    expect(days[6]).toEqual(day(0, [], false));
  });

  it('SPEC-032-06-SC02 — « Ajouter une plage » après 11:00–14:30 donne 15:30–18:30 ; retirer la première laisse 15:30–18:30', () => {
    const added = addSlot(day(1, [slot('11:00', '14:30')]));
    expect(added.slots).toEqual([slot('11:00', '14:30'), slot('15:30', '18:30')]);
    expect(removeSlot(added, 0).slots).toEqual([slot('15:30', '18:30')]);
    expect(openDay(day(2, [], false))).toEqual(day(2, [slot('11:00', '22:00')]));
    const three = addSlot(addSlot(added));
    expect(three.slots).toHaveLength(3);
    expect(addSlot(added).slots[2]?.closes).toBeLessThanOrEqual(1439);
  });

  it('SPEC-032-06-SC03 — « Copier sur tous les jours » sur lundi : les sept jours ont ses deux plages', () => {
    const days = daysFromWindows([
      { weekday: 1, opensMinutes: h('11:00'), closesMinutes: h('14:30') },
      { weekday: 1, opensMinutes: h('18:00'), closesMinutes: h('22:30') },
      { weekday: 3, opensMinutes: h('08:00'), closesMinutes: h('12:00') },
    ]);
    const copied = copyDayToAll(days, 1);
    for (const d of copied) {
      expect(d.open).toBe(true);
      expect(d.slots).toEqual([slot('11:00', '14:30'), slot('18:00', '22:30')]);
    }
  });

  it('SPEC-032-06-SC04 (v2) — 22:00 à 02:00 passe minuit, 11:00 à 11:00 couvre toute la journée : aucun message ; 23:00–23:30 le soir de la plage de nuit la chevauche', () => {
    expect(slotKind(slot('22:00', '02:00'))).toBe('night');
    expect(slotKind(slot('11:00', '11:00'))).toBe('all-day');
    expect(slotKind(slot('11:00', '14:30'))).toBe('day');
    expect(dayProblems(day(1, [slot('22:00', '02:00')])).slots).toEqual([null]);
    expect(dayProblems(day(2, [slot('11:00', '11:00')])).slots).toEqual([null]);
    expect(dayProblems(day(1, [slot('22:00', '02:00'), slot('23:00', '23:30')])).slots).toEqual([
      null,
      'Cette plage chevauche une autre plage du même jour.',
    ]);
    // the night's morning belongs to the next day: a morning slot the same day does not overlap it
    expect(dayProblems(day(1, [slot('22:00', '02:00'), slot('00:30', '01:30')])).slots).toEqual([
      null,
      null,
    ]);
    // the whole day overlaps every other slot of that day
    expect(dayProblems(day(2, [slot('11:00', '11:00'), slot('18:00', '20:00')])).slots).toEqual([
      null,
      'Cette plage chevauche une autre plage du même jour.',
    ]);
  });

  it('SPEC-032-06-SC05 — 11:00–15:00 et 14:00–18:00 : la seconde « chevauche une autre plage du même jour »', () => {
    expect(dayProblems(day(1, [slot('11:00', '15:00'), slot('14:00', '18:00')])).slots).toEqual([
      null,
      'Cette plage chevauche une autre plage du même jour.',
    ]);
    expect(dayProblems(day(1, [slot('11:00', '14:00'), slot('14:00', '18:00')])).slots).toEqual([
      null,
      null,
    ]);
  });

  it('SPEC-032-06-SC06 — un jour ouvert sans plage : « Ajoutez une plage ou fermez ce jour. » ; fermé : rien', () => {
    expect(dayProblems(day(2, [])).day).toBe('Ajoutez une plage ou fermez ce jour.');
    expect(dayProblems(day(2, [], false)).day).toBeNull();
    expect(
      weekProblemCount([day(2, []), day(1, [slot('11:00', '15:00'), slot('14:00', '18:00')])]),
    ).toBe(2);
  });

  it('SPEC-032-06-SC07 — lundi deux plages et samedi une : trois plages partent, jours fermés exclus', () => {
    const days: Day[] = [
      day(1, [slot('11:00', '14:30'), slot('18:00', '22:30')]),
      day(2, [slot('09:00', '10:00')], false),
      day(6, [slot('11:00', '23:30')]),
    ];
    expect(windowsFromDays(days)).toEqual([
      { weekday: 1, opensMinutes: 660, closesMinutes: 870 },
      { weekday: 1, opensMinutes: 1080, closesMinutes: 1350 },
      { weekday: 6, opensMinutes: 660, closesMinutes: 1410 },
    ]);
  });

  it('SPEC-032-06 R7 — « Heure de N’Djamena »', () => {
    expect(cityTimeLabel('Africa/Ndjamena')).toBe('Heure de N’Djamena');
  });

  it('SPEC-032-06-SC04 (v2), SC05, SC06 — l’envoi vérifie chaque jour puis ses plages, dans l’ordre de l’écran ; un jour fermé ne dit rien', () => {
    const days = [
      day(1, [slot('11:00', '15:00'), slot('14:00', '18:00')]),
      day(2, []),
      day(3, [slot('18:00', '02:00'), slot('20:00', '23:00')]),
      day(0, [slot('11:00', '15:00'), slot('14:00', '18:00')], false),
    ];
    const fields = hoursFields(days);
    expect(fields).toEqual([
      'day:1',
      'slot:1:0',
      'slot:1:1',
      'day:2',
      'day:3',
      'slot:3:0',
      'slot:3:1',
      'day:0',
      'slot:0:0',
      'slot:0:1',
    ]);
    const problems = fields
      .map((field) => [field, hoursProblem(field, days)] as const)
      .filter(([, message]) => message !== null);
    expect(problems).toEqual([
      ['slot:1:1', 'Cette plage chevauche une autre plage du même jour.'],
      ['day:2', 'Ajoutez une plage ou fermez ce jour.'],
      ['slot:3:1', 'Cette plage chevauche une autre plage du même jour.'],
    ]);
  });

  it('SPEC-032-06 R4 — « N points à corriger » dit de quel jour et de quelle plage parle chaque message', () => {
    expect(hoursFieldLabel('day:2')).toBe('Mardi');
    expect(hoursFieldLabel('slot:1:1')).toBe('Lundi, plage 2');
    expect(hoursFieldLabel('slot:0:0')).toBe('Dimanche, plage 1');
  });

  it('SPEC-032-06 R2 (v2) — « Ajouter une plage » n’est proposé que si la plage tient', () => {
    expect(canAddSlot(day(1, [slot('11:00', '14:30')]))).toBe(true);
    expect(canAddSlot(day(1, []))).toBe(true);
    expect(canAddSlot(day(1, [slot('00:00', '23:59')]))).toBe(false);
    expect(canAddSlot(day(1, [slot('18:00', '23:30')]))).toBe(false);
    expect(canAddSlot(day(1, [slot('18:00', '02:00')]))).toBe(false);
    expect(canAddSlot(day(1, [slot('11:00', '11:00')]))).toBe(false);
    expect(
      canAddSlot(day(1, [slot('08:00', '09:00'), slot('11:00', '14:00'), slot('18:00', '20:00')])),
    ).toBe(false);
    expect(canAddSlot(day(1, [slot('11:00', '14:30')], false))).toBe(false);
  });
});
