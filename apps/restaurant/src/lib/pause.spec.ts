import { describe, expect, it } from 'vitest';
import {
  applyPause,
  PAUSE_REMINDER_MS,
  STAFF_CANNOT_PAUSE,
  parsePauseMemory,
  pauseControl,
  pauseQuestion,
  pauseStatus,
  pressPause,
  rememberPause,
  reminderDue,
  reminderText,
  snoozeReminder,
} from './pause';

const T12 = Date.parse('2026-12-07T12:00:00+01:00');
const at = (hhmm: string) => Date.parse(`2026-12-07T${hhmm}:00+01:00`);

describe('SPEC-032-04 — la pause', () => {
  it('SPEC-032-04-SC01 — ouvert : un interrupteur allumé « Ouvert » ; le propriétaire est questionné avant la pause', () => {
    const control = pauseControl('OPEN');
    expect(control).toEqual({ kind: 'switch', on: true, label: 'Ouvert', tone: 'success' });
    expect(pressPause(true, true)).toEqual({ kind: 'ask' });
    expect(pauseQuestion('Chez Fatimé')).toEqual({
      title: 'Mettre Chez Fatimé en pause ?',
      text: 'Les clients ne pourront plus commander chez vous jusqu’à ce que vous rouvriez. Les commandes déjà reçues restent sur le tableau.',
    });
  });

  it('SPEC-032-04-SC02 — en pause : éteint, « En pause » ; un toucher rouvre, sans question', () => {
    expect(pauseControl('PAUSED')).toEqual({
      kind: 'switch',
      on: false,
      label: 'En pause',
      tone: 'neutral',
    });
    expect(pressPause(false, true)).toEqual({ kind: 'reopen' });
  });

  it('SPEC-032-04-SC03 — l’équipe : rien ne part, « Seul le propriétaire peut mettre le restaurant en pause. »', () => {
    expect(pressPause(true, false)).toEqual({ kind: 'refuse', message: STAFF_CANNOT_PAUSE });
    expect(pressPause(false, false)).toEqual({ kind: 'refuse', message: STAFF_CANNOT_PAUSE });
    expect(STAFF_CANNOT_PAUSE).toBe('Seul le propriétaire peut mettre le restaurant en pause.');
  });

  it('SPEC-032-04-SC04 — mis en pause à 12:00 : rien à 12:29, « Toujours en pause » à 12:30 ; « Rester en pause » : plus rien avant 13:00', () => {
    const memory = rememberPause(null, true, T12);
    expect(memory).toEqual({ since: T12, remindAt: T12 + PAUSE_REMINDER_MS });
    expect(reminderDue(memory, at('12:29'), true)).toBe(false);
    expect(reminderDue(memory, at('12:30'), true)).toBe(true);
    expect(reminderText('Chez Fatimé', memory!, at('12:30'))).toEqual({
      title: 'Toujours en pause',
      text: 'Chez Fatimé est en pause depuis 30 min : les clients ne peuvent pas commander.',
    });
    const later = snoozeReminder(memory!, at('12:30'));
    expect(reminderDue(later, at('12:59'), true)).toBe(false);
    expect(reminderDue(later, at('13:00'), true)).toBe(true);
    expect(later.since).toBe(T12);
  });

  it('SPEC-032-04-SC04 — le début reste tant que dure la pause, s’efface à la réouverture ; l’équipe n’a pas de rappel ; il se relit sur l’appareil', () => {
    const memory = rememberPause(null, true, T12);
    expect(rememberPause(memory, true, at('12:45'))).toBe(memory);
    expect(rememberPause(memory, false, at('12:45'))).toBeNull();
    expect(reminderDue(memory, at('13:30'), false)).toBe(false);
    expect(parsePauseMemory(JSON.stringify(memory))).toEqual(memory);
    expect(parsePauseMemory('pas du json')).toBeNull();
    expect(parsePauseMemory(null)).toBeNull();
  });

  it('SPEC-032-04-SC05 — hors des horaires : « Fermé », qui mène aux Horaires, sans interrupteur ; indisponible : un mot', () => {
    expect(pauseControl('CLOSED')).toEqual({
      kind: 'text',
      label: 'Fermé',
      tone: 'neutral',
      href: '/restaurant/hours',
    });
    expect(pauseControl('UNAVAILABLE')).toEqual({
      kind: 'text',
      label: 'Indisponible',
      tone: 'neutral',
    });
  });
});

describe('SPEC-032-04 — l’état dans le cadre de la console', () => {
  const noop = () => {};

  it('SPEC-032-04-SC01 — ouvert, pour le propriétaire : un interrupteur allumé « Ouvert »', () => {
    expect(pauseStatus(pauseControl('OPEN'), true, noop)).toEqual({
      label: 'Ouvert',
      tone: 'success',
      toggle: { on: true, onToggle: noop },
    });
  });

  it('SPEC-032-04-SC03 — pour l’équipe : le même interrupteur, indisponible (son toucher reste reçu pour dire pourquoi)', () => {
    expect(pauseStatus(pauseControl('PAUSED'), false, noop)).toEqual({
      label: 'En pause',
      tone: 'neutral',
      toggle: { on: false, onToggle: noop, disabled: true },
    });
  });

  it('SPEC-032-04-SC05 — hors des horaires : « Fermé », un lien vers les Horaires, pas d’interrupteur', () => {
    expect(pauseStatus(pauseControl('CLOSED'), true, noop)).toEqual({
      label: 'Fermé',
      tone: 'neutral',
      href: '/restaurant/hours',
    });
    expect(pauseStatus(pauseControl('UNAVAILABLE'), true, noop)).toEqual({
      label: 'Indisponible',
      tone: 'neutral',
    });
  });

  it('SPEC-032-04-SC06 — le serveur refuse la pause : « Le changement n’a pas pu être enregistré. Réessayez. » et rien n’est retenu ; l’état relu « OPEN » se dit « Ouvert » (la relecture elle-même : vérifiée dans Chrome)', async () => {
    const refused = await applyPause('paused', () => Promise.reject(new Error('409')), 1_000);
    expect(refused).toEqual({
      ok: false,
      notice: 'Le changement n’a pas pu être enregistré. Réessayez.',
    });
    expect(pauseControl('OPEN')).toMatchObject({ kind: 'switch', on: true, label: 'Ouvert' });
  });

  it('SPEC-032-04 R2, R5 — la pause acceptée retient son début ; la réouverture l’efface', async () => {
    const paused = await applyPause('paused', () => Promise.resolve(), 1_000);
    expect(paused).toEqual({ ok: true, memory: rememberPause(null, true, 1_000) });
    expect(await applyPause('active', () => Promise.resolve(), 2_000)).toEqual({
      ok: true,
      memory: null,
    });
  });
});
