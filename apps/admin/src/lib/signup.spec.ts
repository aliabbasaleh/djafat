import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, type SignedIn, type SignOutResult } from '@djafat/sdk';
import {
  getAccessToken,
  getDeviceToken,
  getRefreshToken,
  getStoredUser,
  setDeviceToken,
  setSession,
} from './auth-storage';
import {
  SIGNUP_FIELDS,
  SIGNUP_TEXTS,
  codeIntro,
  createdParts,
  createdText,
  finishSignup,
  signupRefusal,
  signupRequest,
} from './signup';

// FEAT-047 — docs/features/FEAT-047-admin-fin-du-plan (SPEC-047-01: signing up in the admin console).
// Expected outcomes come from the spec; the console writes the typographic apostrophe.

const straight = (text: string | null | undefined) => text?.replace(/’/g, "'") ?? null;

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
    dispatchEvent: vi.fn(),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** The answer of `POST /auth/register/verify`: a customer's new session, and the trusted device. */
function created(access: string, deviceToken?: string): SignedIn {
  return {
    access,
    accessExpiresAt: '2026-12-27T10:15:00.000Z',
    refresh: `${access}-refresh`,
    refreshExpiresAt: '2027-01-26T10:00:00.000Z',
    user: {
      id: 'u-new',
      phone: '+23566123456',
      email: 'awa@exemple.td',
      emailVerified: true,
      phoneVerified: false,
      hasPassword: true,
      fullName: 'Awa Mahamat',
      roles: ['customer'],
    },
    ...(deviceToken ? { deviceToken } : {}),
  };
}

describe('signupRequest — one request, a customer’s (SPEC-047-01 R3, R4)', () => {
  it('SPEC-047-01 R4 — the four fields of a customer’s request, no type, never the confirmation', () => {
    expect(
      signupRequest({
        fullName: 'Awa Mahamat',
        phone: '66 12 34 56',
        email: 'awa@exemple.td',
        password: 'Baobab-Moursal-77',
        confirm: 'Baobab-Moursal-77',
      }),
    ).toEqual({
      fullName: 'Awa Mahamat',
      phone: '66 12 34 56',
      email: 'awa@exemple.td',
      password: 'Baobab-Moursal-77',
    });
  });

  it('SPEC-047-01 R3 — the five fields of the form, in screen order', () => {
    expect(SIGNUP_FIELDS).toEqual(['fullName', 'phone', 'email', 'password', 'confirm']);
  });
});

describe('signupRefusal — each refusal at its place (SPEC-047-01 R5)', () => {
  it('SPEC-047-01-SC04 — an address that has an account: the sentence under the address', () => {
    const out = signupRefusal(
      new ApiClientError({ status: 409, code: 'EMAIL_ALREADY_USED', message: 'x' }),
    );
    expect(straight(out.fields.email)).toBe(
      "Cette adresse a déjà un compte DJAFAT : inutile d'en créer un autre. Donnez le numéro de ce compte à un administrateur.",
    );
    expect(out.general).toBeNull();
    expect(Object.keys(out.fields)).toEqual(['email']);
  });

  it('SPEC-047-01-SC04 — a number that has an account: the sentence under the number', () => {
    const out = signupRefusal(
      new ApiClientError({ status: 409, code: 'PHONE_ALREADY_USED', message: 'x' }),
    );
    expect(straight(out.fields.phone)).toBe(
      "Ce numéro a déjà un compte DJAFAT : inutile d'en créer un autre. Donnez ce numéro à un administrateur.",
    );
    expect(out.general).toBeNull();
  });

  it('SPEC-047-01-SC04 — the server out of reach: at the top, in its real cause', () => {
    const out = signupRefusal(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' }),
    );
    expect(out.fields).toEqual({});
    expect(out.general).toBe(
      'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.',
    );
  });

  it('SPEC-047-01 R5 — a field the server refused goes under it, in the SDK’s words', () => {
    const fixed = signupRefusal(
      new ApiClientError({ status: 422, code: 'PHONE_FIXED_LINE', message: 'x' }),
    );
    expect(Object.keys(fixed.fields)).toEqual(['phone']);
    expect(fixed.general).toBeNull();
    const named = signupRefusal(
      new ApiClientError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'x',
        details: [{ path: 'fullName', message: 'Indiquez votre nom complet.' }],
      }),
    );
    expect(named.fields).toEqual({ fullName: 'Indiquez votre nom complet.' });
  });

  it('SPEC-047-01 « Erreurs » — too many requests, an e-mail that could not go: at the top', () => {
    expect(
      signupRefusal(new ApiClientError({ status: 429, code: 'RATE_LIMITED', message: 'x' })),
    ).toMatchObject({ fields: {}, general: 'Trop de demandes. Réessayez dans quelques minutes.' });
    expect(
      straight(
        signupRefusal(new ApiClientError({ status: 503, code: 'EMAIL_UNAVAILABLE', message: 'x' }))
          .general,
      ),
    ).toBe("Le message n'a pas pu partir. Réessayez dans un instant.");
    // An answer without a cause still says something at the top.
    expect(straight(signupRefusal(new Error('boom')).general)).toBe(
      "L'inscription n'a pas pu être envoyée.",
    );
  });
});

describe('finishSignup — the right code: the account made, nothing kept (SPEC-047-01 R7, R9)', () => {
  it('SPEC-047-01-SC02 — the new session closed with its own token; no token, no user kept; the device kept', async () => {
    const closeSession = vi.fn(
      (_token: string): Promise<SignOutResult> => Promise.resolve({ revoked: true }),
    );
    const outcome = await finishSignup(created('new-access', 'device-new'), {
      closeSession,
      setDeviceToken,
    });
    expect(closeSession).toHaveBeenCalledTimes(1);
    expect(closeSession).toHaveBeenCalledWith('new-access');
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
    expect(getDeviceToken()).toBe('device-new');
    expect(outcome).toEqual({ phone: '+23566123456' });
  });

  it('SPEC-047-01-SC07 — a console session already kept here: never used, never closed, still there', async () => {
    setSession({
      access: 'kept-access',
      refresh: 'kept-refresh',
      user: { id: 'u-admin', phone: '+23566000007', fullName: 'Admin', roles: ['admin'] },
    });
    const closeSession = vi.fn(
      (_token: string): Promise<SignOutResult> => Promise.resolve({ revoked: true }),
    );
    await finishSignup(created('new-access', 'device-new'), { closeSession, setDeviceToken });
    expect(closeSession.mock.calls).toEqual([['new-access']]);
    expect(getAccessToken()).toBe('kept-access');
    expect(getRefreshToken()).toBe('kept-refresh');
    expect(getStoredUser()?.id).toBe('u-admin');
    expect(getDeviceToken()).toBe('device-new');
  });

  it('SPEC-047-01-SC07 — a closing without network throws nothing: « Compte créé » all the same', async () => {
    const offline = await finishSignup(created('new-access', 'device-new'), {
      closeSession: () => Promise.resolve({ revoked: false, reason: 'network' }),
      setDeviceToken,
    });
    expect(offline).toEqual({ phone: '+23566123456' });
    // Even a closing that throws (it should not) does not stop the screen that follows.
    await expect(
      finishSignup(created('other-access'), {
        closeSession: () => Promise.reject(new Error('boom')),
        setDeviceToken,
      }),
    ).resolves.toEqual({ phone: '+23566123456' });
    expect(getAccessToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
    expect(getDeviceToken()).toBe('device-new');
  });

  it('SPEC-047-01 R7 — no device token in the answer: nothing to keep', async () => {
    const keep = vi.fn();
    await finishSignup(created('new-access'), {
      closeSession: () => Promise.resolve({ revoked: true }),
      setDeviceToken: keep,
    });
    expect(keep).not.toHaveBeenCalled();
  });
});

describe('the words of the sign-up (SPEC-047-01 R1, R2, R3, R6, R8)', () => {
  it('SPEC-047-01 R8 — « Compte créé » gives the number as the fields write it', () => {
    expect(straight(createdText('+23566123456'))).toBe(
      'Pour ouvrir la console, un administrateur DJAFAT doit donner un rôle à ce compte. Donnez-lui son numéro de téléphone : 66 12 34 56. Il le retrouve dans « Utilisateurs ».',
    );
    expect(SIGNUP_TEXTS.created).toBe('Compte créé');
    expect(SIGNUP_TEXTS.backToLogin).toBe('Retour à la connexion');
  });

  it('SPEC-047-01 R8 — the number and « Utilisateurs » stand apart, so that the page keeps each on one line', () => {
    const { before, number, between, place, end } = createdParts('+23566123456');
    expect(number).toBe('66 12 34 56');
    expect(place).toBe('« Utilisateurs »');
    expect(`${before}${number}${between}${place}${end}`).toBe(createdText('+23566123456'));
    expect(before.endsWith('téléphone : ')).toBe(true);
    expect(between).toBe('. Il le retrouve dans ');
  });

  it('SPEC-047-01 R6 — the code step names the masked address', () => {
    expect(codeIntro('awa@exemple.td')).toBe(
      'Entrez le code à 6 chiffres envoyé à a***@exemple.td (valable 5 min).',
    );
    expect(SIGNUP_TEXTS.codeTitle).toBe('Vérifiez votre e-mail');
    expect(SIGNUP_TEXTS.resent).toBe('Un nouveau code vient de partir.');
    expect(SIGNUP_TEXTS.resendIn(42)).toBe('Renvoyer le code (dans 42 s)');
    expect(straight(SIGNUP_TEXTS.changeEmail)).toBe("Modifier l'adresse e-mail");
  });

  it('SPEC-047-01 R1, R2, R3 — the links, the title and what the page is for', () => {
    expect(SIGNUP_TEXTS.title).toBe('Créer un compte');
    expect(straight(SIGNUP_TEXTS.intro)).toBe(
      "Pour l'équipe DJAFAT. Un administrateur donne ensuite l'accès à la console.",
    );
    expect(SIGNUP_TEXTS.noAccount).toBe('Pas encore de compte ?');
    expect(SIGNUP_TEXTS.haveAccount).toBe('Déjà un compte ?');
    expect(SIGNUP_TEXTS.submit).toBe('Créer mon compte');
    expect(SIGNUP_TEXTS.hint).toBe('Un code de confirmation sera envoyé à votre adresse e-mail.');
  });
});
