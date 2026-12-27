import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  accountErrorMessage,
  teamPasswordLogin,
  teamVerifyCode,
  type SignedIn,
} from '@djafat/sdk';
import {
  adminSessionKeeper,
  clearSession,
  getAccessToken,
  getDeviceToken,
  getStoredUser,
  setDeviceToken,
  setSession,
} from './auth-storage';

// FEAT-021 — docs/features/FEAT-021-equipe-connexion-email (SPEC-021-03, admin console).

const EMAIL = 'hawa@djafat.td';
const PASSWORD = 'Baobab-Moursal-77';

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

function signedIn(roles: string[], deviceToken?: string): SignedIn {
  return {
    access: 'acc-1',
    accessExpiresAt: '2026-11-22T10:15:00.000Z',
    refresh: 'ref-1',
    refreshExpiresAt: '2026-12-22T10:00:00.000Z',
    user: {
      id: 'u-hawa',
      phone: '+23566000001',
      email: EMAIL,
      emailVerified: true,
      phoneVerified: false,
      hasPassword: true,
      fullName: 'Hawa Ali',
      roles,
    },
    ...(deviceToken ? { deviceToken } : {}),
  };
}

describe('SPEC-021-03 — admin console login by e-mail and password', () => {
  // SPEC-021-03-SC01
  it('SPEC-021-03-SC01 — remembered device: its token goes with the password, signed in without a code', async () => {
    setDeviceToken('device-admin');
    const passwordLogin = vi.fn(() =>
      Promise.resolve({ status: 'signed_in' as const, ...signedIn(['admin']) }),
    );

    const step = await teamPasswordLogin(
      { passwordLogin },
      { email: EMAIL, password: PASSWORD, deviceToken: getDeviceToken() },
      adminSessionKeeper,
    );

    expect(passwordLogin).toHaveBeenCalledWith(
      expect.objectContaining({ deviceToken: 'device-admin' }),
    );
    expect(step).toEqual({ kind: 'signed_in' });
    expect(getAccessToken()).toBe('acc-1');
    expect(getStoredUser()?.roles).toEqual(['admin']);
  });

  // SPEC-021-03-SC02
  it('SPEC-021-03-SC02 — new browser: code by e-mail; « Se souvenir » keeps this console’s token, which survives sign-out', async () => {
    const step = await teamPasswordLogin(
      {
        passwordLogin: () =>
          Promise.resolve({
            status: 'code_required' as const,
            challengeId: 'ch-1',
            expiresAt: '2026-11-22T10:10:00.000Z',
            sentTo: { channel: 'email' as const, destination: 'h***@djafat.td' },
            channels: [],
          }),
      },
      { email: EMAIL, password: PASSWORD, deviceToken: getDeviceToken() },
      adminSessionKeeper,
    );
    expect(step).toMatchObject({ kind: 'code', destination: 'h***@djafat.td' });
    expect(getAccessToken()).toBeNull();

    const outcome = await teamVerifyCode(
      { verifyLoginCode: () => Promise.resolve(signedIn(['super_admin'], 'device-new')) },
      { challengeId: 'ch-1', code: '123456', rememberDevice: true },
      adminSessionKeeper,
    );
    expect(outcome).toBe('signed_in');

    clearSession();
    expect(getAccessToken()).toBeNull();
    expect(getDeviceToken()).toBe('device-new');
    expect(window.localStorage.getItem('djafat.admin.device')).toBe('device-new');
  });

  // SPEC-021-03-SC03
  it('SPEC-021-03-SC03 — wrong password: « E-mail ou mot de passe incorrect. » and nothing kept', async () => {
    const wrong = new ApiClientError({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid credentials',
    });

    await expect(
      teamPasswordLogin(
        { passwordLogin: () => Promise.reject(wrong) },
        { email: EMAIL, password: 'pas-le-bon', deviceToken: null },
        adminSessionKeeper,
      ),
    ).rejects.toBe(wrong);
    expect(accountErrorMessage(wrong, 'Connexion impossible pour le moment.')).toBe(
      'E-mail ou mot de passe incorrect.',
    );
    expect(getAccessToken()).toBeNull();
    expect(getDeviceToken()).toBeNull();
  });

  // SPEC-021-03-SC04, SPEC-047-02-SC01
  it('SPEC-021-03-SC04, SPEC-047-02-SC01 — a customer account is refused, told how to get access, and nothing is kept', async () => {
    const step = await teamPasswordLogin(
      {
        passwordLogin: () =>
          Promise.resolve({ status: 'signed_in' as const, ...signedIn(['customer'], 'device-x') }),
      },
      { email: EMAIL, password: PASSWORD, deviceToken: null },
      adminSessionKeeper,
    );

    expect(step).toEqual({ kind: 'denied' });
    // The console's refusal message (SPEC-021-03 v2, SPEC-047-02 R1; the screen uses the typographic
    // apostrophe): it now says how to get the access.
    expect(adminSessionKeeper.deniedMessage.replace(/’/g, "'")).toBe(
      "Ce compte n'a pas accès à l'administration DJAFAT. Pour l'obtenir, un administrateur doit lui donner un rôle.",
    );
    expect(getAccessToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
    expect(getDeviceToken()).toBeNull();
  });

  it('keeps the console rule: a refused account also drops the session this browser held', async () => {
    setSession({
      access: 'acc-old',
      refresh: 'ref-old',
      user: { id: 'u-old', phone: '+23566000009', fullName: null, roles: ['admin'] },
    });
    const step = await teamPasswordLogin(
      {
        passwordLogin: () =>
          Promise.resolve({ status: 'signed_in' as const, ...signedIn(['customer'], 'device-x') }),
      },
      { email: EMAIL, password: PASSWORD, deviceToken: null },
      adminSessionKeeper,
    );

    expect(step).toEqual({ kind: 'denied' });
    expect(getAccessToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });
});
