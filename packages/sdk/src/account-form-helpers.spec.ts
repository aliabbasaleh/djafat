import { describe, expect, it } from 'vitest';
import {
  SIGNUP_STEP_FIELDS,
  codeFromInput,
  groupPhoneInput,
  loginEmailError,
  loginPasswordError,
  passwordChecklist,
  whatsappHelpHref,
} from './account-form.js';

const states = (password: string, context = {}) =>
  passwordChecklist(password, context).map((rule) => [rule.id, rule.state]);

describe('SPEC-029-03 — les aides à la saisie (logique partagée)', () => {
  it('SPEC-029-03-SC05 — chaque règle du mot de passe : vraie, fausse ou pas encore lisible', () => {
    expect(states('abc')).toEqual([
      ['length', 'unmet'],
      ['common', 'pending'],
      ['personal', 'pending'],
    ]);
    expect(states('azertyuiop')).toEqual([
      ['length', 'met'],
      ['common', 'unmet'],
      ['personal', 'pending'],
    ]);
    expect(states('abakar2026x', { fullName: 'Abakar' })).toEqual([
      ['length', 'met'],
      ['common', 'met'],
      ['personal', 'unmet'],
    ]);
    expect(
      states('Moursal-2026!', { fullName: 'Abakar Mahamat', email: 'abakar@gmail.com' }),
    ).toEqual([
      ['length', 'met'],
      ['common', 'met'],
      ['personal', 'met'],
    ]);
    expect(passwordChecklist('Moursal-2026!').map((rule) => rule.label)).toEqual([
      'Au moins 8 caractères',
      'Pas un mot de passe courant ni une suite (azerty, 12345678…)',
      'Ni votre nom, ni votre e-mail, ni votre numéro',
    ]);
  });

  it('SPEC-029-03 « Erreurs » — plus de 128 caractères : la règle de longueur le dit', () => {
    const [length] = passwordChecklist('a'.repeat(129));
    expect(length).toEqual({ id: 'length', label: 'Au plus 128 caractères', state: 'unmet' });
  });

  it('SPEC-029-03-SC07 — le numéro groupé par deux ; collé avec l’indicatif, ramené au numéro du Tchad', () => {
    expect(groupPhoneInput('66123456')).toBe('66 12 34 56');
    expect(groupPhoneInput('+235 66 12 34 56')).toBe('66 12 34 56');
    expect(groupPhoneInput('0023566123456')).toBe('66 12 34 56');
    expect(groupPhoneInput('23566123456')).toBe('66 12 34 56');
    expect(groupPhoneInput('6612')).toBe('66 12');
    expect(groupPhoneInput('+33 6 12 34 56 78')).toBe('+33 6 12 34 56 78');
    expect(groupPhoneInput('+2')).toBe('+2');
    expect(groupPhoneInput('٦٦١٢٣٤٥٦')).toBe('66 12 34 56');
  });

  it('SPEC-029-03 R1 — le code garde les chiffres, six au plus', () => {
    expect(codeFromInput('482 915')).toBe('482915');
    expect(codeFromInput('Code : 482915')).toBe('482915');
    expect(codeFromInput('4829157')).toBe('482915');
    expect(codeFromInput('٤٨٢٩١٥')).toBe('482915');
  });
});

describe('SPEC-029-01 et SPEC-029-02 — ligne d’aide, champs de connexion, étapes', () => {
  it('SPEC-029-01-SC04 — l’adresse WhatsApp du numéro des commandes ; aucune sans numéro valide', () => {
    expect(whatsappHelpHref('+23566868973')).toBe('https://wa.me/23566868973');
    expect(whatsappHelpHref('66 86 89 73')).toBe('https://wa.me/23566868973');
    expect(whatsappHelpHref('')).toBeNull();
    expect(whatsappHelpHref(undefined)).toBeNull();
    expect(whatsappHelpHref('numéro')).toBeNull();
  });

  it('SPEC-029-02 R8 — l’e-mail et le mot de passe d’un formulaire de connexion', () => {
    expect(loginEmailError('')).toBe('Indiquez votre adresse e-mail.');
    expect(loginEmailError('abakar')).toBe('Adresse e-mail invalide.');
    expect(loginEmailError(' abakar@gmail.com ')).toBeNull();
    expect(loginPasswordError('')).toBe('Indiquez votre mot de passe.');
    expect(loginPasswordError('x')).toBeNull();
  });

  it('SPEC-029-04 R2 — les champs de chaque étape, dans l’ordre de l’écran', () => {
    expect(SIGNUP_STEP_FIELDS.account).toEqual([
      'fullName',
      'phone',
      'email',
      'password',
      'confirm',
    ]);
    expect(SIGNUP_STEP_FIELDS.courier[0]).toBe('vehicle');
    expect(SIGNUP_STEP_FIELDS.restaurant[0]).toBe('restaurantName');
  });
});
