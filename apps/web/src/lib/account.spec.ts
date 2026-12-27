import { describe, expect, it } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import {
  accountErrorMessage,
  channelButtons,
  compteHref,
  fieldErrorsFromApi,
  passwordSectionMode,
  phoneSectionState,
  safeRedirect,
  signupDoneTitle,
  siteRegistrationRequest,
  siteSignupType,
  validateRegisterForm,
} from './account';

// FEAT-020 — docs/features/FEAT-020-compte-email-mot-de-passe (SPEC-020-07, SPEC-020-09, SPEC-020-10).
// Expected values are the specs'.

const FORM = {
  fullName: 'Awa Hassan',
  phone: '66 12 34 56',
  email: 'awa@example.td',
  password: 'kissar-boulou-27',
  confirm: 'kissar-boulou-27',
};

const apiError = (status: number, code: ApiClientError['code'], details?: unknown) =>
  new ApiClientError({ status, code, message: `server says ${code}`, details });

describe('SPEC-020-07 — the account page', () => {
  // SPEC-020-07-SC02
  it('SPEC-020-07-SC02 — only internal paths are followed; /connexion?redirect=X becomes /compte?redirect=X', () => {
    expect(safeRedirect('/panier')).toBe('/panier');
    expect(safeRedirect('/commandes/abc')).toBe('/commandes/abc');
    expect(safeRedirect('//evil.example')).toBe('/');
    expect(safeRedirect('https://evil.example')).toBe('/');
    expect(safeRedirect(null)).toBe('/');
    expect(compteHref('/panier')).toBe('/compte?redirect=%2Fpanier');
    expect(compteHref('//evil.example')).toBe('/compte');
    expect(compteHref(null, 'inscription')).toBe('/compte?onglet=inscription');
    // Review FEAT-020 #1: the URL parser drops tabs and line breaks and reads « \\ » as « / ».
    expect(safeRedirect('/\t/evil.example')).toBe('/');
    expect(safeRedirect('/\n\\evil.example')).toBe('/');
    expect(safeRedirect('/\\evil.example')).toBe('/');
    expect(safeRedirect('/ /evil.example')).toBe('/%20/evil.example');
    expect(safeRedirect('/panier?etape=2#adresse')).toBe('/panier?etape=2#adresse');
    expect(compteHref('/\t/evil.example')).toBe('/compte');
    // Review 2: dot segments must not collapse into a leading « // » after normalising.
    for (const sneaky of [
      '/..//evil.example',
      '/.//evil.example',
      '/%2e%2e//evil.example',
      '/x/..//evil.example/p',
    ]) {
      expect(safeRedirect(sneaky)).toBe('/');
    }
  });

  // SPEC-020-07-SC03
  it('SPEC-020-07-SC03 — empty name, different confirmation, « motdepasse »: each error under its field', () => {
    expect(validateRegisterForm({ ...FORM, fullName: '' })).toEqual({
      fullName: 'Indiquez votre nom complet.',
    });
    expect(validateRegisterForm({ ...FORM, confirm: 'autre-chose-99' })).toEqual({
      confirm: 'Les mots de passe ne correspondent pas.',
    });
    expect(
      validateRegisterForm({ ...FORM, password: 'motdepasse', confirm: 'motdepasse' }),
    ).toEqual({ password: 'Ce mot de passe est trop courant : choisissez-en un autre.' });
    expect(validateRegisterForm(FORM)).toEqual({});
  });

  // SPEC-020-07-SC04
  it('SPEC-020-07-SC04 — a 422 goes under E-mail and Mot de passe; PHONE_ALREADY_USED under the phone', () => {
    const fields = ['fullName', 'phone', 'email', 'password', 'confirm'] as const;
    const invalid = fieldErrorsFromApi(
      apiError(422, 'VALIDATION_ERROR', [
        { path: 'email', message: 'adresse e-mail invalide' },
        { path: 'password', message: 'Au moins 8 caractères.' },
      ]),
      fields,
      'fallback',
    );
    expect(invalid).toEqual({
      fields: { email: 'adresse e-mail invalide', password: 'Au moins 8 caractères.' },
      general: null,
      code: 'VALIDATION_ERROR',
    });
    const taken = fieldErrorsFromApi(apiError(409, 'PHONE_ALREADY_USED'), fields, 'fallback');
    expect(taken.general).toBeNull();
    expect(taken.fields.phone).toMatch(/^Ce numéro a déjà un compte/);
    // Review FEAT-020 #15: the « Se connecter » link keys off the code, not the message.
    expect(taken.code).toBe('PHONE_ALREADY_USED');
  });

  // SPEC-020-07-SC05
  it('SPEC-020-07-SC05 — channels: e-mail on, the others « Bientôt disponible »; all on; e-mail alone on failure', () => {
    const today = channelButtons([
      { id: 'whatsapp', available: false },
      { id: 'sms', available: false },
      { id: 'email', available: true },
    ]);
    expect(today.map((b) => [b.id, b.enabled, b.note])).toEqual([
      ['email', true, null],
      ['whatsapp', false, 'Bientôt disponible'],
      ['sms', false, 'Bientôt disponible'],
    ]);
    const later = channelButtons([
      { id: 'whatsapp', available: true },
      { id: 'sms', available: true },
      { id: 'email', available: true },
    ]);
    expect(later.map((b) => b.enabled)).toEqual([true, true, true]);
    // SPEC-020-07 v2 (FEAT-023): no wa.me link on the button — it comes with the code
    // the screen asks for (SPEC-023-01 R4).
    expect(later[1]).not.toHaveProperty('link');
    expect(channelButtons(null).map((b) => b.id)).toEqual(['email']);
  });
});

describe('SPEC-020-10 — logging in on the site', () => {
  // SPEC-020-10-SC01
  it('SPEC-020-10-SC01 — every error has its own French message', () => {
    const codes: Array<ApiClientError['code']> = [
      'INVALID_CREDENTIALS',
      'OTP_LOCKED',
      'RATE_LIMITED',
      'NETWORK',
      'OTP_INVALID',
      'PHONE_NOT_CONFIRMED',
    ];
    const messages = codes.map((code) => accountErrorMessage(apiError(400, code), 'fallback'));
    expect(messages[0]).toBe('E-mail ou mot de passe incorrect.');
    expect(messages[4]).toBe('Code invalide ou expiré.');
    expect(new Set(messages).size).toBe(codes.length);
    expect(messages).not.toContain('fallback');
  });
});

describe('SPEC-020-09 — « Mon profil »', () => {
  // SPEC-020-09-SC01
  it('SPEC-020-09-SC01 — the password section: change, set, or add an e-mail first', () => {
    expect(passwordSectionMode({ hasPassword: true, emailVerified: true })).toBe('change');
    expect(passwordSectionMode({ hasPassword: false, emailVerified: true })).toBe('set');
    expect(passwordSectionMode({ hasPassword: false, emailVerified: false })).toBe('needs-email');
  });

  // SPEC-020-09-SC02
  it('SPEC-020-09-SC02 — the phone section: confirmed; both « Bientôt disponible »; SMS on', () => {
    expect(phoneSectionState({ phoneVerified: true }, null).confirmed).toBe(true);
    const off = phoneSectionState({ phoneVerified: false }, [
      { id: 'whatsapp', available: false },
      { id: 'sms', available: false },
      { id: 'email', available: true },
    ]);
    expect(off).toMatchObject({
      confirmed: false,
      whatsapp: { enabled: false, note: 'Bientôt disponible' },
      sms: { enabled: false, note: 'Bientôt disponible' },
    });
    const sms = phoneSectionState({ phoneVerified: false }, [
      { id: 'whatsapp', available: false },
      { id: 'sms', available: true },
      { id: 'email', available: true },
    ]);
    expect(sms.sms).toMatchObject({ enabled: true, note: null });
  });
});

// FEAT-022 — docs/features/FEAT-022-inscription-par-type-de-compte (SPEC-022-01).
describe('SPEC-022-01 — the customer keeps FEAT-020’s sign-up', () => {
  const RESTAURANT = {
    restaurantName: 'Chez Fatimé',
    neighbourhood: 'n-1',
    neighbourhoodOther: '',
    acceptTerms: true,
  };

  it('SPEC-022-01-SC03 — the customer request is FEAT-020’s: the same four fields, no type added', () => {
    expect(siteRegistrationRequest('customer', FORM, RESTAURANT)).toEqual({
      fullName: 'Awa Hassan',
      phone: '66 12 34 56',
      email: 'awa@example.td',
      password: 'kissar-boulou-27',
    });
  });

  // SPEC-022-01 v5 (FEAT-046): the courier's request is sent by the courier app now
  // (apps/courier/lib/signup.spec.ts, SPEC-046-01 R4).
  it('SPEC-022-01 R3 — a restaurant adds its type and fields', () => {
    expect(siteRegistrationRequest('restaurant', FORM, RESTAURANT)).toMatchObject({
      accountType: 'restaurant',
      restaurantName: 'Chez Fatimé',
      neighbourhoodId: 'n-1',
      acceptTerms: true,
    });
  });
});

// FEAT-046 — docs/features/FEAT-046-livreur-fin-du-plan (SPEC-046-03).
describe('SPEC-046-03 — the site without the courier’s form', () => {
  it('SPEC-046-03 R1, R3 — `?inscription=restaurant` is the restaurant’s; `livreur`, `client`, unknown or none, the customer’s', () => {
    expect(siteSignupType('restaurant')).toBe('restaurant');
    for (const asked of ['livreur', 'client', 'admin', '', null, undefined, ['livreur']]) {
      expect(siteSignupType(asked)).toBe('customer');
    }
  });
});

describe('signupDoneTitle — the site draws its check (FEAT-042)', () => {
  it('SPEC-042-04-SC03 — « Compte restaurant créé » : sans émoji', () => {
    expect(signupDoneTitle('Chez Fatimé')).toBe('Compte restaurant créé');
    expect(signupDoneTitle('')).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
