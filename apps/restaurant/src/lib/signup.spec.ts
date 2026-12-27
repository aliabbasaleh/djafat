import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  OTHER_NEIGHBOURHOOD,
  acceptTeamSignIn,
  checkOnSubmit,
  codeCheckError,
  teamPasswordLogin,
  type MeProfile,
  type SignedIn,
} from '@djafat/sdk';
import {
  getAccessToken,
  getDeviceToken,
  getRefreshToken,
  getStoredUser,
  restaurantSessionKeeper,
} from './auth-storage';
import {
  BECOME_TEXTS,
  EMPTY_ACCOUNT,
  EMPTY_RESTAURANT,
  becomeRestaurant,
  codeIntro,
  createdText,
  restaurantFields,
  signupRefusal,
  signupRequest,
  signupRule,
  signupStepFields,
  signupStepView,
  takenField,
  type RestaurantSignupValues,
} from './signup';

// FEAT-048 — docs/features/FEAT-048-resto-fin-du-plan (SPEC-048-01, SPEC-048-02): the restaurant's
// sign-up in its own console.

const VALUES: RestaurantSignupValues = {
  account: {
    fullName: 'Khadidja Oumar',
    phone: '66 91 23 45',
    email: 'khadidja@example.com',
    password: 'Baobab-Moursal-77',
    confirm: 'Baobab-Moursal-77',
  },
  restaurant: {
    restaurantName: ' Chez Khadidja ',
    neighbourhood: 'nb-moursal',
    neighbourhoodOther: '',
    acceptTerms: true,
  },
};
const EMPTY: RestaurantSignupValues = { account: EMPTY_ACCOUNT, restaurant: EMPTY_RESTAURANT };
const refusal = (status: number, code: ApiClientError['code'], message = 'x') =>
  new ApiClientError({ status, code, message });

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
afterEach(() => vi.unstubAllGlobals());

const USER: MeProfile = {
  id: 'u-khadidja',
  phone: '+23566912345',
  email: 'khadidja@example.com',
  emailVerified: true,
  phoneVerified: false,
  hasPassword: true,
  fullName: 'Khadidja Oumar',
  roles: ['customer', 'restaurant_owner'],
};
const signedIn = (roles: string[]): SignedIn => ({
  access: 'acc-1',
  accessExpiresAt: '2026-12-27T10:15:00.000Z',
  refresh: 'ref-1',
  refreshExpiresAt: '2027-01-27T10:00:00.000Z',
  user: { ...USER, roles },
  deviceToken: 'device-1',
});
const stored = () => [getAccessToken(), getRefreshToken(), getStoredUser(), getDeviceToken()];

describe('SPEC-048-01 — the two steps', () => {
  it('SPEC-048-01 R2, R3 — « Étape 1 sur 2 · Vous », « Étape 2 sur 2 · Votre restaurant », « Nom du quartier » with « Autre » only', () => {
    expect(signupStepView('account')).toEqual({
      step: 1,
      progress: 'Étape 1 sur 2',
      title: 'Vous',
    });
    expect(signupStepView('details')).toEqual({
      step: 2,
      progress: 'Étape 2 sur 2',
      title: 'Votre restaurant',
    });
    expect(restaurantFields('nb-moursal')).toEqual([
      'restaurantName',
      'neighbourhood',
      'acceptTerms',
    ]);
    expect(restaurantFields(OTHER_NEIGHBOURHOOD)).toEqual([
      'restaurantName',
      'neighbourhood',
      'neighbourhoodOther',
      'acceptTerms',
    ]);
  });

  it('SPEC-048-01-SC03 — each empty step: every field says its problem, in screen order; nothing about the other step', () => {
    const account = checkOnSubmit({}, signupStepFields('account', ''), EMPTY, signupRule);
    expect(account.problems).toEqual(['fullName', 'phone', 'email', 'password']);
    const details = checkOnSubmit({}, signupStepFields('details', ''), EMPTY, signupRule);
    expect(details.problems).toEqual(['restaurantName', 'neighbourhood', 'acceptTerms']);
    for (const step of ['account', 'details'] as const) {
      const fields = signupStepFields(step, VALUES.restaurant.neighbourhood);
      expect(checkOnSubmit({}, fields, VALUES, signupRule).problems).toEqual([]);
    }
  });

  it('SPEC-048-01 R5 — the request: a restaurant’s type and fields, none of a courier’s', () => {
    expect(signupRequest(VALUES)).toEqual({
      fullName: 'Khadidja Oumar',
      phone: '66 91 23 45',
      email: 'khadidja@example.com',
      password: 'Baobab-Moursal-77',
      accountType: 'restaurant',
      restaurantName: 'Chez Khadidja',
      acceptTerms: true,
      neighbourhoodId: 'nb-moursal',
    });
  });

  it('SPEC-048-01-SC04 — a number already used: back to « Vous », under the number, with « Se connecter »; the server cut: at the top, the step kept', () => {
    const taken = signupRefusal(refusal(409, 'PHONE_ALREADY_USED'));
    expect(taken.step).toBe('account');
    expect(taken.fields.phone).toMatch(/^Ce numéro a déjà un compte/);
    expect(taken.general).toBeNull();
    expect(takenField(taken.code)).toBe('phone');
    expect(takenField('EMAIL_ALREADY_USED')).toBe('email');
    expect(takenField(null)).toBeNull();

    const cut = signupRefusal(refusal(0, 'NETWORK', 'Failed to fetch'));
    expect(cut.step).toBeNull();
    expect(cut.fields).toEqual({});
    expect(cut.general).toMatch(/^Connexion au serveur impossible/);
    expect(takenField(cut.code)).toBeNull();
  });

  it('SPEC-048-01 R5 — a refusal about the restaurant stays at the second step, under its field', () => {
    const unknown = signupRefusal(refusal(422, 'NEIGHBOURHOOD_UNKNOWN'));
    expect(unknown.step).toBe('details');
    expect(unknown.fields).toEqual({
      neighbourhood: 'Ce quartier ne fait pas partie de la liste.',
    });
    // About the birth date, which this form does not have: at the top, never lost.
    const other = signupRefusal(refusal(422, 'UNDERAGE'));
    expect(other.step).toBeNull();
    expect(other.general).toBe('L’inscription n’a pas pu être envoyée.');
  });

  it('SPEC-048-01 R6, R8 — the code’s sentence with the address masked; what comes next, the restaurant named', () => {
    expect(codeIntro('khadidja@example.com')).toMatch(
      /^Entrez le code à 6 chiffres envoyé à k.*@example\.com \(valable 5 min\)\.$/,
    );
    expect(codeIntro('khadidja@example.com')).not.toContain('khadidja@');
    expect(codeCheckError(refusal(401, 'OTP_INVALID')).underCode).toBe('Code invalide ou expiré.');
    expect(createdText('Chez Khadidja')).toBe(
      '« Chez Khadidja » n’est pas encore visible des clients. Complétez son dossier en 5 étapes : emplacement, horaires, menu, photos, papiers et Mobile Money. DJAFAT vérifie, puis le met en ligne.',
    );
  });

  it('SPEC-048-01-SC07 — the right code: a session with the role is kept with its device; without the role, nothing is', async () => {
    expect(await acceptTeamSignIn(signedIn(['customer']), restaurantSessionKeeper)).toBe('denied');
    expect(stored()).toEqual([null, null, null, null]);
    expect(restaurantSessionKeeper.deniedMessage).toBe(
      'Ce compte n’est rattaché à aucun restaurant DJAFAT.',
    );

    expect(
      await acceptTeamSignIn(signedIn(['customer', 'restaurant_owner']), restaurantSessionKeeper),
    ).toBe('signed_in');
    expect(getAccessToken()).toBe('acc-1');
    expect(getDeviceToken()).toBe('device-1');
    expect(getStoredUser()?.roles).toEqual(['customer', 'restaurant_owner']);
  });
});

describe('SPEC-048-02 — with an account that exists', () => {
  it('SPEC-048-02-SC03 — signed in without a restaurant: its session is handed over, the browser keeps nothing', async () => {
    const holdDenied = vi.fn();
    const answer = signedIn(['customer']);
    const step = await teamPasswordLogin(
      { passwordLogin: () => Promise.resolve({ status: 'signed_in' as const, ...answer }) },
      { email: 'khadidja@example.com', password: 'Baobab-Moursal-77', deviceToken: null },
      { ...restaurantSessionKeeper, holdDenied },
    );
    expect(step).toEqual({ kind: 'denied' });
    expect(holdDenied).toHaveBeenCalledTimes(1);
    expect(holdDenied.mock.calls[0]?.[0]).toMatchObject({ access: 'acc-1', refresh: 'ref-1' });
    expect(stored()).toEqual([null, null, null, null]);
  });

  it('SPEC-048-02 R3, R4 — « Inscrire mon restaurant »: the restaurant’s fields sent, the renewed session with the role; nothing stored by the request', async () => {
    const become = vi.fn(() => Promise.resolve(USER));
    const tokens = { access: 'acc-2', refresh: 'ref-2' };
    const outcome = await becomeRestaurant(
      { become, me: () => Promise.resolve(USER), renew: () => Promise.resolve(tokens) },
      VALUES.restaurant,
    );
    expect(become).toHaveBeenCalledWith({
      restaurantName: 'Chez Khadidja',
      acceptTerms: true,
      neighbourhoodId: 'nb-moursal',
    });
    expect(outcome).toEqual({ kind: 'granted', user: USER, tokens });
    expect(stored()).toEqual([null, null, null, null]);
  });

  it('SPEC-048-02 R4, R7 — an answer without a restaurant role is refused; the words of a session not renewed', async () => {
    const calls = {
      become: () => Promise.resolve({ ...USER, roles: ['customer'] }),
      me: () => Promise.resolve(USER),
      renew: () => Promise.resolve(null),
    };
    expect(await becomeRestaurant(calls, VALUES.restaurant)).toEqual({
      kind: 'refused',
      fields: {},
      general: 'La demande n’a pas pu être envoyée.',
    });
    const given = { ...calls, become: () => Promise.resolve(USER) };
    expect(await becomeRestaurant(given, VALUES.restaurant)).toEqual({ kind: 'relogin' });
    expect(BECOME_TEXTS.relogin).toBe(
      'Votre restaurant est inscrit : connectez-vous de nouveau pour continuer.',
    );
  });
});
