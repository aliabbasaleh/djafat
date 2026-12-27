import { describe, expect, it } from 'vitest';
import { COURIER_SIGNUP_MESSAGES } from '@djafat/core';
import {
  ApiClientError,
  OTHER_NEIGHBOURHOOD,
  checkOnSubmit,
  signupFieldErrors,
  type FieldChecks,
} from '@djafat/sdk';
import {
  EMPTY_ACCOUNT,
  EMPTY_COURIER,
  accountCreatedText,
  courierRegistration,
  signupBack,
  signupFieldRule,
  signupStepFields,
  signupStepView,
  stepOfRefusal,
  type CourierSignupField,
  type CourierSignupValues,
  type SignupStep,
} from './signup';

// FEAT-046 — docs/features/FEAT-046-livreur-fin-du-plan (SPEC-046-01, the sign-up in the courier app).

const TODAY = '2026-12-26';
const rule = signupFieldRule(TODAY);
const EMPTY: CourierSignupValues = { account: EMPTY_ACCOUNT, courier: EMPTY_COURIER };
const FILLED: CourierSignupValues = {
  account: {
    fullName: 'Moussa Abdelkerim',
    phone: '66 12 34 56',
    email: 'moussa.livreur@gmail.com',
    password: 'Baobab-Moursal-77',
    confirm: 'Baobab-Moursal-77',
  },
  courier: {
    vehicle: 'moto',
    neighbourhood: 'nb-moursal',
    neighbourhoodOther: '',
    birthDate: '2001-04-12',
    acceptTerms: true,
  },
};

function submit(step: 'account' | 'activity', values: CourierSignupValues) {
  const checks: FieldChecks<CourierSignupField> = {};
  return checkOnSubmit(checks, signupStepFields(step, values.courier.neighbourhood), values, rule);
}

describe('SPEC-046-01 — the two steps of the sign-up', () => {
  it('SPEC-046-01-SC03 — « Vous » empty: every field says what is missing, « Nom complet » first', () => {
    const result = submit('account', EMPTY);

    // The SDK's rules (R2): the confirmation follows its password, so an empty one says nothing
    // while the password is empty too.
    expect(result.problems).toEqual(['fullName', 'phone', 'email', 'password']);
    for (const field of result.problems) expect(result.checks[field]?.message).toBeTruthy();
    expect(result.checks.confirm?.message).toBeNull();
    expect(
      submit('account', { ...EMPTY, account: { ...EMPTY_ACCOUNT, password: 'Baobab-Moursal-77' } })
        .problems,
    ).toEqual(['fullName', 'phone', 'email', 'confirm']);
  });

  it('SPEC-046-01-SC03 — « Vous » filled: nothing to correct, and « Votre activité » is not checked yet', () => {
    const result = submit('account', { ...FILLED, courier: EMPTY_COURIER });

    expect(result.problems).toEqual([]);
    expect(Object.keys(result.checks)).toEqual([
      'fullName',
      'phone',
      'email',
      'password',
      'confirm',
    ]);
  });

  it('SPEC-046-01-SC04 — 17 years old today in N’Djamena: the age message under the birth date', () => {
    const result = submit('activity', {
      ...FILLED,
      courier: { ...FILLED.courier, birthDate: '2009-12-27' },
    });

    expect(result.problems).toEqual(['birthDate']);
    expect(result.checks.birthDate?.message).toBe(COURIER_SIGNUP_MESSAGES.underage);
    // 18 years on the day itself is enough.
    expect(
      submit('activity', { ...FILLED, courier: { ...FILLED.courier, birthDate: '2008-12-26' } })
        .problems,
    ).toEqual([]);
  });

  it('SPEC-046-01 R3 — « Nom du quartier » is a field of the step only with « Autre »', () => {
    expect(signupStepFields('activity', 'nb-moursal')).toEqual([
      'vehicle',
      'neighbourhood',
      'birthDate',
      'acceptTerms',
    ]);
    expect(signupStepFields('activity', OTHER_NEIGHBOURHOOD)).toEqual([
      'vehicle',
      'neighbourhood',
      'neighbourhoodOther',
      'birthDate',
      'acceptTerms',
    ]);
  });

  it('SPEC-046-01 R2, R3 — the step bar reads « Étape 1 sur 2, Vous », then « Étape 2 sur 2, Votre activité »', () => {
    expect(signupStepView('account')).toEqual({
      step: 1,
      progress: 'Étape 1 sur 2',
      title: 'Vous',
      label: 'Étape 1 sur 2, Vous',
    });
    expect(signupStepView('activity').label).toBe('Étape 2 sur 2, Votre activité');
  });
});

describe('SPEC-046-01 R4 — what « Créer mon compte » sends', () => {
  // Moved from the site's tests (apps/web/src/lib/account.spec.ts) with the form, FEAT-046.
  it('SPEC-046-01 R4, SPEC-022-01 R3 — the account’s four fields, the courier’s type and its fields', () => {
    expect(courierRegistration(FILLED)).toEqual({
      fullName: 'Moussa Abdelkerim',
      phone: '66 12 34 56',
      email: 'moussa.livreur@gmail.com',
      password: 'Baobab-Moursal-77',
      accountType: 'courier',
      vehicle: 'moto',
      neighbourhoodId: 'nb-moursal',
      birthDate: FILLED.courier.birthDate,
      acceptTerms: true,
    });
  });
});

describe('SPEC-046-01 — « Retour » and the server’s refusals', () => {
  it('SPEC-046-01-SC10 — back from the code: « Votre activité », then « Vous », then the sign-in', () => {
    const visited: Array<SignupStep | 'login'> = [];
    let step: SignupStep | 'login' = 'code';
    while (step !== 'login') {
      step = signupBack(step);
      visited.push(step);
    }
    expect(visited).toEqual(['activity', 'account', 'login']);
  });

  it('SPEC-046-01-SC06 — a number that has an account: « Vous » again, the words under the number', () => {
    const refused = signupFieldErrors(
      new ApiClientError({ status: 409, code: 'PHONE_ALREADY_USED', message: 'Phone in use' }),
      "L'inscription n'a pas pu être envoyée.",
    );

    expect(refused.fields.phone).toBe(
      "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
    );
    expect(refused.general).toBeNull();
    expect(stepOfRefusal(refused.fields)).toBe('account');
  });

  it('SPEC-046-01 « Erreurs » — under 18 or an unknown neighbourhood: « Votre activité »; the network: no step', () => {
    const fallback = "L'inscription n'a pas pu être envoyée.";
    const underage = signupFieldErrors(
      new ApiClientError({ status: 422, code: 'UNDERAGE', message: 'Underage' }),
      fallback,
    );
    const unknown = signupFieldErrors(
      new ApiClientError({ status: 422, code: 'NEIGHBOURHOOD_UNKNOWN', message: 'Unknown' }),
      fallback,
    );
    const network = signupFieldErrors(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' }),
      fallback,
    );

    expect(stepOfRefusal(underage.fields)).toBe('activity');
    expect(stepOfRefusal(unknown.fields)).toBe('activity');
    expect(stepOfRefusal(network.fields)).toBeNull();
    expect(network.general).toBe(
      'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.',
    );
  });
});

describe('SPEC-046-01 — « Compte livreur créé »', () => {
  it('SPEC-046-01-SC11 — a moto names the licence and the vehicle’s papers; a bicycle does not', () => {
    const moto = accountCreatedText('moto');
    const velo = accountCreatedText('velo');

    expect(moto).toBe(
      'Pour recevoir des courses, complétez votre dossier : photo, pièce d’identité, permis, papiers du véhicule, Mobile Money et contact en cas d’urgence. DJAFAT vérifie, puis vous valide.',
    );
    expect(velo).toBe(
      'Pour recevoir des courses, complétez votre dossier : photo, pièce d’identité, Mobile Money et contact en cas d’urgence. DJAFAT vérifie, puis vous valide.',
    );
    expect(accountCreatedText('voiture')).toBe(moto);
    expect(accountCreatedText('a_pied')).toBe(velo);
  });
});
