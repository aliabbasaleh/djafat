import { describe, expect, it, vi } from 'vitest';
import { ApiClientError, type CourierSignupFields, type MeProfile } from '@djafat/sdk';
import {
  COURIER_RELOGIN_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  accountName,
  becomeBack,
  becomeCourier,
  emailCodeRefusal,
  emailStepFields,
  firstBecomeStep,
  type BecomeCalls,
  type BecomeStep,
} from './become';

// FEAT-046 — docs/features/FEAT-046-livreur-fin-du-plan (SPEC-046-02, « Devenir livreur avec ce
// compte » in the courier app).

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
const BY_PHONE: MeProfile = {
  ...CUSTOMER,
  email: null,
  emailVerified: false,
  phoneVerified: true,
  hasPassword: false,
  fullName: null,
};
const FIELDS: CourierSignupFields = {
  vehicle: 'moto',
  birthDate: '2001-04-12',
  acceptTerms: true,
  neighbourhoodId: 'nb-moursal',
};
const TOKENS = { access: 'acc-2', refresh: 'ref-2' };

function refusal(code: ApiClientError['code'], message: string, status = 409) {
  return new ApiClientError({ status, code, message });
}

function calls(overrides: Partial<BecomeCalls> = {}): BecomeCalls {
  return {
    becomeCourier: vi.fn(() => Promise.resolve({ ...CUSTOMER, roles: ['customer', 'courier'] })),
    me: vi.fn(() => Promise.resolve({ ...CUSTOMER, roles: ['customer', 'courier'] })),
    renew: vi.fn(() => Promise.resolve(TOKENS)),
    ...overrides,
  };
}

describe('SPEC-046-02 — the steps for this account', () => {
  it('SPEC-046-02-SC01 — an account made by a phone code: the address first, with the name', () => {
    expect(firstBecomeStep(BY_PHONE)).toBe('email');
    expect(emailStepFields(BY_PHONE)).toEqual({
      askName: true,
      askCurrentPassword: false,
      email: '',
    });
  });

  it('SPEC-046-02-SC02 — an account with a confirmed address: « Votre activité » at once', () => {
    expect(firstBecomeStep(CUSTOMER)).toBe('activity');
  });

  it('SPEC-046-02 R2 — an address waiting for its code is written already; a password asks for itself', () => {
    expect(
      emailStepFields({
        ...CUSTOMER,
        email: 'halime@gmial.com',
        emailVerified: false,
        hasPassword: true,
      }),
    ).toEqual({ askName: false, askCurrentPassword: true, email: 'halime@gmial.com' });
  });

  it('SPEC-046-02 R1 — the account named: its name, else its number as written in Chad, else its address', () => {
    expect(accountName(CUSTOMER)).toBe('Halimé Abakar');
    expect(accountName(BY_PHONE)).toBe('66 11 22 33');
    expect(accountName({ fullName: '  ', phone: '', email: 'halime@gmail.com' })).toBe(
      'halime@gmail.com',
    );
  });

  it('SPEC-046-02-SC09 — back from « Votre activité » to the address, then « Annuler »', () => {
    const visited: Array<BecomeStep | 'cancel'> = [];
    let step: BecomeStep | 'cancel' = 'activity';
    while (step !== 'cancel') {
      step = becomeBack(step, true);
      visited.push(step);
    }
    expect(visited).toEqual(['email', 'cancel']);
    expect(becomeBack('email-code', true)).toBe('email');
    // SPEC-046-02-SC02: no address step was asked — back is « Annuler » at once.
    expect(becomeBack('activity', false)).toBe('cancel');
  });
});

describe('SPEC-046-02 — « Devenir livreur »', () => {
  it('SPEC-046-02 R4 — accepted: one renewal, and the account as the server gave it, courier', async () => {
    const made = calls();

    const outcome = await becomeCourier(made, FIELDS);

    expect(made.becomeCourier).toHaveBeenCalledWith(FIELDS);
    expect(made.renew).toHaveBeenCalledTimes(1);
    expect(made.me).not.toHaveBeenCalled();
    expect(outcome).toEqual({
      kind: 'courier',
      user: { ...CUSTOMER, roles: ['customer', 'courier'] },
      tokens: TOKENS,
    });
  });

  it('SPEC-046-02 R4 — an answer without the role is not taken for one: nothing renewed, no courier', async () => {
    const made = calls({ becomeCourier: vi.fn(() => Promise.resolve(CUSTOMER)) });

    expect(await becomeCourier(made, FIELDS)).toEqual({
      kind: 'refused',
      fields: {},
      general: 'La demande n’a pas pu être envoyée.',
    });
    expect(made.renew).not.toHaveBeenCalled();
  });

  it('SPEC-046-02-SC06 — the answer lost, sent again: `ROLE_ALREADY_HELD`, the account read again, a courier', async () => {
    const made = calls({
      becomeCourier: vi.fn(() =>
        Promise.reject(
          refusal(
            'ROLE_ALREADY_HELD',
            'Ce compte est déjà livreur : ouvrez l’application livreur.',
          ),
        ),
      ),
    });

    const outcome = await becomeCourier(made, FIELDS);

    expect(made.renew).toHaveBeenCalledTimes(1);
    expect(made.me).toHaveBeenCalledTimes(1);
    expect(outcome).toMatchObject({ kind: 'courier', tokens: TOKENS });
  });

  it('SPEC-046-02-SC05 — a role the team removed: the server’s words, and no courier', async () => {
    const words = 'Ce compte a déjà été livreur : contactez DJAFAT pour reprendre.';
    const made = calls({
      becomeCourier: vi.fn(() => Promise.reject(refusal('ROLE_ALREADY_HELD', words))),
      me: vi.fn(() => Promise.resolve(CUSTOMER)),
    });

    expect(await becomeCourier(made, FIELDS)).toEqual({ kind: 'revoked', message: words });
  });

  it('SPEC-046-02 « Erreurs » — the role given but the session not renewed: sign in again', async () => {
    const made = calls({ renew: vi.fn(() => Promise.resolve(null)) });

    expect(await becomeCourier(made, FIELDS)).toEqual({ kind: 'relogin' });
    expect(COURIER_RELOGIN_MESSAGE).toBe(
      'Votre compte est livreur : connectez-vous de nouveau pour continuer.',
    );
  });

  it('SPEC-046-02 « Erreurs » — `ROLE_ALREADY_HELD`, then the held session refused (the renewal too): it expired, sign in again', async () => {
    const made = calls({
      becomeCourier: vi.fn(() =>
        Promise.reject(
          refusal(
            'ROLE_ALREADY_HELD',
            'Ce compte est déjà livreur : ouvrez l’application livreur.',
          ),
        ),
      ),
      // The renewal refused drops the held tokens: the account is then read without one.
      renew: vi.fn(() => Promise.resolve(null)),
      me: vi.fn(() => Promise.reject(refusal('UNAUTHENTICATED', 'Missing bearer token.', 401))),
    });

    expect(await becomeCourier(made, FIELDS)).toEqual({ kind: 'expired' });
    expect(SESSION_EXPIRED_MESSAGE).toBe('Votre session a expiré : connectez-vous de nouveau.');
  });

  it('SPEC-046-02-SC08 — `ROLE_ALREADY_HELD`, then the network cut before the account is read again: thrown, for the screen to say at the top', async () => {
    const cut = new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' });
    const made = calls({
      becomeCourier: vi.fn(() =>
        Promise.reject(
          refusal(
            'ROLE_ALREADY_HELD',
            'Ce compte est déjà livreur : ouvrez l’application livreur.',
          ),
        ),
      ),
      renew: vi.fn(() => Promise.resolve(null)),
      me: vi.fn(() => Promise.reject(cut)),
    });

    await expect(becomeCourier(made, FIELDS)).rejects.toBe(cut);
  });

  it('SPEC-046-02 « Erreurs » — the address no longer confirmed: back to its step, with the words', async () => {
    const made = calls({
      becomeCourier: vi.fn(() =>
        Promise.reject(refusal('EMAIL_NOT_VERIFIED', 'Email not verified')),
      ),
    });

    expect(await becomeCourier(made, FIELDS)).toEqual({
      kind: 'email',
      message: "Confirmez d'abord votre adresse e-mail.",
    });
    expect(made.renew).not.toHaveBeenCalled();
  });

  it('SPEC-046-02 « Erreurs » — under 18 under the birth date, an unknown neighbourhood under the neighbourhood', async () => {
    const underage = await becomeCourier(
      calls({
        becomeCourier: vi.fn(() => Promise.reject(refusal('UNDERAGE', 'Underage', 422))),
      }),
      FIELDS,
    );
    const unknown = await becomeCourier(
      calls({
        becomeCourier: vi.fn(() =>
          Promise.reject(refusal('NEIGHBOURHOOD_UNKNOWN', 'Unknown', 422)),
        ),
      }),
      FIELDS,
    );

    expect(underage).toEqual({
      kind: 'refused',
      fields: { birthDate: 'Il faut avoir au moins 18 ans pour livrer avec DJAFAT.' },
      general: null,
    });
    expect(unknown).toEqual({
      kind: 'refused',
      fields: { neighbourhood: 'Ce quartier ne fait pas partie de la liste.' },
      general: null,
    });
  });

  it('SPEC-046-02-SC07 — another account’s address, refused once its code is typed: back under the address, in the profile’s words', () => {
    // FEAT-046-Q35: `POST /me/email` sends the code; `POST /me/email/verify` refuses the address.
    const taken = refusal(
      'EMAIL_ALREADY_USED',
      'Cette adresse e-mail est déjà utilisée par un autre compte.',
    );
    expect(emailCodeRefusal(taken)).toEqual({
      takenAddress: 'Cette adresse est déjà utilisée par un autre compte.',
      underCode: null,
      general: null,
    });
  });

  it('SPEC-046-02-SC07 — a wrong code under the six boxes; the network at the top', () => {
    expect(emailCodeRefusal(refusal('OTP_INVALID', 'Invalid code', 400))).toEqual({
      takenAddress: null,
      underCode: 'Code invalide ou expiré.',
      general: null,
    });
    const cut = new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' });
    const network = emailCodeRefusal(cut);
    expect(network.takenAddress).toBeNull();
    expect(network.underCode).toBeNull();
    expect(network.general).toMatch(/^Connexion au serveur impossible/);
  });

  it('SPEC-046-02-SC08 — the network cut: thrown, for the screen to say at the top; nothing renewed', async () => {
    const cut = new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' });
    const made = calls({ becomeCourier: vi.fn(() => Promise.reject(cut)) });

    await expect(becomeCourier(made, FIELDS)).rejects.toBe(cut);
    expect(made.renew).not.toHaveBeenCalled();
  });
});
