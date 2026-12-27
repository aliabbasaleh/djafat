import { describe, expect, it, vi } from 'vitest';
import type { MeProfile } from './auth.js';
import {
  SESSION_EXPIRED_MESSAGE,
  accountName,
  becomeBack,
  becomeRole,
  emailCodeRefusal,
  emailStepFields,
  firstBecomeStep,
  type BecomeRoleCalls,
  type BecomeStep,
} from './become-role.js';
import { ApiClientError } from './http.js';
import type { RestaurantField } from './account-form.js';

// FEAT-048 — docs/features/FEAT-048-resto-fin-du-plan (SPEC-048-02): an account that exists takes
// an app's role. Written for the restaurant console's; `apps/courier/lib/become.spec.ts` holds the
// courier's cases over the same code, unchanged (SPEC-048-02-SC08).

const CUSTOMER: MeProfile = {
  id: 'u-halime',
  phone: '+23566112233',
  email: 'halime@gmail.com',
  emailVerified: true,
  phoneVerified: false,
  hasPassword: true,
  fullName: 'Halimé Abakar',
  roles: ['customer'],
};
const OWNER: MeProfile = { ...CUSTOMER, roles: ['customer', 'restaurant_owner'] };
const BY_PHONE: MeProfile = {
  ...CUSTOMER,
  email: null,
  emailVerified: false,
  phoneVerified: true,
  hasPassword: false,
  fullName: null,
};
const TOKENS = { access: 'acc-2', refresh: 'ref-2' };
const INPUT = { restaurantName: 'Chez Halimé', acceptTerms: true };
type Input = typeof INPUT;
const FALLBACK = 'La demande n’a pas pu être envoyée.';
const HELD_WORDS = 'Ce compte a déjà un restaurant enregistré : contactez DJAFAT.';
const CUT = new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' });

const refusal = (code: ApiClientError['code'], message: string, status = 409) =>
  new ApiClientError({ status, code, message });

function calls(overrides: Partial<BecomeRoleCalls<Input>> = {}) {
  return {
    become: vi.fn(() => Promise.resolve(OWNER)),
    me: vi.fn(() => Promise.resolve(OWNER)),
    renew: vi.fn(() => Promise.resolve(TOKENS)),
    ...overrides,
  };
}
const run = (made: BecomeRoleCalls<Input>) =>
  becomeRole<RestaurantField, Input>(made, INPUT, {
    hasRole: (user) => user.roles.includes('restaurant_owner'),
    fields: ['restaurantName', 'neighbourhood', 'neighbourhoodOther', 'acceptTerms'],
    fallback: FALLBACK,
  });

describe('SPEC-048-02 — the steps for this account', () => {
  it('SPEC-048-02-SC02 — made by a phone code, without a name or an address: the address step first, then its code, then the restaurant', () => {
    expect(firstBecomeStep(BY_PHONE)).toBe('email');
    expect(emailStepFields(BY_PHONE)).toEqual({
      askName: true,
      askCurrentPassword: false,
      email: '',
    });
    expect(accountName(BY_PHONE)).toBe('66 11 22 33');
  });

  it('SPEC-048-02 R1, R2 — a confirmed address: the restaurant at once; an address waiting for its code is written already', () => {
    expect(firstBecomeStep(CUSTOMER)).toBe('activity');
    expect(accountName(CUSTOMER)).toBe('Halimé Abakar');
    expect(emailStepFields({ ...CUSTOMER, emailVerified: false })).toEqual({
      askName: false,
      askCurrentPassword: true,
      email: 'halime@gmail.com',
    });
  });

  it('SPEC-048-02-SC04 — back through the steps, « Annuler » at the first', () => {
    const back = (step: BecomeStep, asked: boolean) => becomeBack(step, asked);
    expect(back('email-code', true)).toBe('email');
    expect(back('activity', true)).toBe('email');
    expect(back('email', true)).toBe('cancel');
    expect(back('activity', false)).toBe('cancel');
  });

  it('SPEC-048-02 R2 — another account’s address goes back under the address, a wrong code under the boxes, the network at the top', () => {
    expect(emailCodeRefusal(refusal('EMAIL_ALREADY_USED', 'taken'))).toEqual({
      takenAddress: 'Cette adresse est déjà utilisée par un autre compte.',
      underCode: null,
      general: null,
    });
    expect(emailCodeRefusal(refusal('OTP_INVALID', 'Invalid code', 400)).underCode).toBe(
      'Code invalide ou expiré.',
    );
    expect(emailCodeRefusal(CUT).general).toMatch(/^Connexion au serveur impossible/);
  });
});

describe('SPEC-048-02 — asking for the role', () => {
  it('SPEC-048-02 R4 — accepted: one renewal, the account and the tokens that carry the role', async () => {
    const made = calls();
    expect(await run(made)).toEqual({ kind: 'granted', user: OWNER, tokens: TOKENS });
    expect(made.become).toHaveBeenCalledWith(INPUT);
    expect(made.renew).toHaveBeenCalledTimes(1);
    expect(made.me).not.toHaveBeenCalled();
  });

  it('SPEC-048-02-SC03 — an answer without the role is not taken for one: nothing renewed, nothing to store', async () => {
    const made = calls({ become: vi.fn(() => Promise.resolve(CUSTOMER)) });
    expect(await run(made)).toEqual({ kind: 'refused', fields: {}, general: FALLBACK });
    expect(made.renew).not.toHaveBeenCalled();
  });

  it('SPEC-048-02-SC05 — the role removed by the team: the server’s words', async () => {
    const made = calls({
      become: vi.fn(() => Promise.reject(refusal('ROLE_ALREADY_HELD', HELD_WORDS))),
      me: vi.fn(() => Promise.resolve(CUSTOMER)),
    });
    expect(await run(made)).toEqual({ kind: 'revoked', message: HELD_WORDS });
  });

  it('SPEC-048-02-SC06 — the first answer lost, sent again: the account read again has the role, it goes in', async () => {
    const made = calls({
      become: vi.fn(() => Promise.reject(refusal('ROLE_ALREADY_HELD', HELD_WORDS))),
    });
    expect(await run(made)).toEqual({ kind: 'granted', user: OWNER, tokens: TOKENS });
    expect(made.renew).toHaveBeenCalledTimes(1);
    expect(made.me).toHaveBeenCalledTimes(1);
  });

  it('SPEC-048-02-SC07 — the network cut, at the sending or while the account is read again: thrown, for the top of the screen', async () => {
    const cut = calls({ become: vi.fn(() => Promise.reject(CUT)) });
    await expect(run(cut)).rejects.toBe(CUT);
    expect(cut.renew).not.toHaveBeenCalled();

    const later = calls({
      become: vi.fn(() => Promise.reject(refusal('ROLE_ALREADY_HELD', HELD_WORDS))),
      me: vi.fn(() => Promise.reject(CUT)),
    });
    await expect(run(later)).rejects.toBe(CUT);
  });

  it('SPEC-048-02 R7 — the session not renewed: sign in again; refused by the server: it expired', async () => {
    const noRenewal = { renew: vi.fn(() => Promise.resolve(null)) };
    expect(await run(calls(noRenewal))).toEqual({ kind: 'relogin' });
    const expired = calls({
      ...noRenewal,
      become: vi.fn(() => Promise.reject(refusal('ROLE_ALREADY_HELD', HELD_WORDS))),
      me: vi.fn(() => Promise.reject(refusal('UNAUTHENTICATED', 'Missing bearer token.', 401))),
    });
    expect(await run(expired)).toEqual({ kind: 'expired' });
    expect(SESSION_EXPIRED_MESSAGE).toBe('Votre session a expiré : connectez-vous de nouveau.');
  });

  it('SPEC-048-02 « Erreurs » — the address no longer confirmed: back to its step', async () => {
    const made = calls({
      become: vi.fn(() => Promise.reject(refusal('EMAIL_NOT_VERIFIED', 'Email not verified'))),
    });
    expect(await run(made)).toEqual({
      kind: 'email',
      message: "Confirmez d'abord votre adresse e-mail.",
    });
  });

  it('SPEC-048-02 R3 — a refusal under its field; about a field the form does not have, at the top', async () => {
    const own = calls({
      become: vi.fn(() => Promise.reject(refusal('NEIGHBOURHOOD_UNKNOWN', 'Unknown', 422))),
    });
    expect(await run(own)).toEqual({
      kind: 'refused',
      fields: { neighbourhood: 'Ce quartier ne fait pas partie de la liste.' },
      general: null,
    });
    // `UNDERAGE` is about the birth date, which a restaurant is not asked for.
    const other = calls({
      become: vi.fn(() => Promise.reject(refusal('UNDERAGE', 'Underage', 422))),
    });
    expect(await run(other)).toEqual({ kind: 'refused', fields: {}, general: FALLBACK });
  });
});
