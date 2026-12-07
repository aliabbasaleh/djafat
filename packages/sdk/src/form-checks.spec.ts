import { describe, expect, it } from 'vitest';
import {
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  problemsTitle,
  withServerErrors,
  type FieldChecks,
} from './form-checks.js';

type Field = 'phone' | 'password' | 'confirm';
interface Values {
  readonly phone: string;
  readonly password: string;
  readonly confirm: string;
}
const rule = (field: Field, v: Values): string | null => {
  if (field === 'phone') return v.phone.startsWith('22') ? 'Ce numéro est un fixe.' : null;
  if (field === 'password') return v.password.length < 8 ? 'Au moins 8 caractères.' : null;
  return v.confirm === v.password ? null : 'Les mots de passe ne correspondent pas.';
};
const values = (patch: Partial<Values> = {}): Values => ({
  phone: '',
  password: '',
  confirm: '',
  ...patch,
});
const none: FieldChecks<Field> = {};

describe('SPEC-029-02-SC08 — la règle partagée du moment des messages', () => {
  it('R1 — pendant la première saisie, aucun message', () => {
    const checks = checkOnChange(none, 'phone', values({ phone: '22 51' }), rule);
    expect(messageOf(checks, 'phone')).toBeUndefined();
  });

  it('R2 — en quittant un champ tapé, le message ; un champ vide traversé ne montre rien', () => {
    const typed = checkOnChange(none, 'phone', values({ phone: '22 51 00 00' }), rule);
    expect(
      messageOf(checkOnBlur(typed, 'phone', values({ phone: '22 51 00 00' }), rule), 'phone'),
    ).toBe('Ce numéro est un fixe.');
    expect(checkOnBlur(none, 'password', values(), rule)).toBe(none);
  });

  it('R3 — après un message, chaque touche revérifie : il disparaît dès que c’est juste, revient si on refausse', () => {
    let checks = checkOnChange(none, 'phone', values({ phone: '22' }), rule);
    checks = checkOnBlur(checks, 'phone', values({ phone: '22' }), rule);
    checks = checkOnChange(checks, 'phone', values({ phone: '66' }), rule);
    expect(messageOf(checks, 'phone')).toBeUndefined();
    checks = checkOnChange(checks, 'phone', values({ phone: '22' }), rule);
    expect(messageOf(checks, 'phone')).toBe('Ce numéro est un fixe.');
  });

  it('R3 — la confirmation, déjà signalée, suit le mot de passe', () => {
    let checks = checkOnChange(
      none,
      'confirm',
      values({ password: 'moursal-2026', confirm: 'x' }),
      rule,
    );
    checks = checkOnBlur(
      checks,
      'confirm',
      values({ password: 'moursal-2026', confirm: 'x' }),
      rule,
    );
    expect(messageOf(checks, 'confirm')).toBe('Les mots de passe ne correspondent pas.');
    checks = checkOnChange(checks, 'password', values({ password: 'x', confirm: 'x' }), rule);
    expect(messageOf(checks, 'confirm')).toBeUndefined();
  });

  it('R4 — l’envoi vérifie chaque champ et rend les problèmes dans l’ordre de l’écran', () => {
    const { checks, problems } = checkOnSubmit(
      none,
      ['phone', 'password', 'confirm'],
      values({ phone: '22 51 00 00', password: 'abc', confirm: 'abc' }),
      rule,
    );
    expect(problems).toEqual(['phone', 'password']);
    expect(messageOf(checks, 'phone')).toBe('Ce numéro est un fixe.');
    expect(messageOf(checks, 'password')).toBe('Au moins 8 caractères.');
    expect(messageOf(checks, 'confirm')).toBeUndefined();
    // Sent once, the faulty fields are checked at every key (R3).
    const after = checkOnChange(checks, 'password', values({ password: 'moursal-2026' }), rule);
    expect(messageOf(after, 'password')).toBeUndefined();
  });

  it('R7 — l’erreur du serveur s’affiche, puis s’en va quand on modifie le champ', () => {
    let checks = withServerErrors(none, { phone: 'Ce numéro a déjà un compte.' });
    expect(messageOf(checks, 'phone')).toBe('Ce numéro a déjà un compte.');
    checks = checkOnChange(checks, 'phone', values({ phone: '66 12 34 57' }), rule);
    expect(messageOf(checks, 'phone')).toBeUndefined();
  });

  it('R5 — le titre de l’encadré', () => {
    expect(problemsTitle(1)).toBe('1 point à corriger');
    expect(problemsTitle(4)).toBe('4 points à corriger');
  });
});
