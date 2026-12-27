import { courierApplicationItems, type CourierItem, type CourierVehicle } from '@djafat/core';
import {
  OTHER_NEIGHBOURHOOD,
  SIGNUP_STEP_FIELDS,
  registrationRequest,
  validateCourierFields,
  validateRegisterForm,
  type CourierField,
  type CourierFieldValues,
  type FieldErrors,
  type RegisterField,
  type RegisterFormValues,
  type RegistrationRequest,
  type RestaurantFieldValues,
  type SignupField,
} from '@djafat/sdk';

/**
 * FEAT-046 (SPEC-046-01): the courier's sign-up in the app — « Vous », then
 * « Votre activité », then the e-mail code. The rules and their words are the
 * SDK's (the site's and the customer app's); this file only says which fields
 * each step shows, where « Retour » goes, which step a refusal reopens and what
 * « Compte livreur créé » lists. No UI, no calls.
 */

/** A field of the courier's sign-up, in the SDK's names. */
export type CourierSignupField = RegisterField | CourierField;

export interface CourierSignupValues {
  readonly account: RegisterFormValues;
  readonly courier: CourierFieldValues;
}

/** `registrationRequest` takes a restaurant's fields too; a courier sends none of them. */
const NO_RESTAURANT: RestaurantFieldValues = {
  restaurantName: '',
  neighbourhood: '',
  neighbourhoodOther: '',
  acceptTerms: false,
};

/**
 * SPEC-046-01 R4: what « Créer mon compte » sends to `POST /auth/register` — the SDK's request,
 * the courier's type and fields added (SPEC-022-01 R3; the site sent it before FEAT-046).
 */
export function courierRegistration(values: CourierSignupValues): RegistrationRequest {
  return registrationRequest('courier', values.account, values.courier, NO_RESTAURANT);
}

/** The two steps of the form, then the code (R2–R4). */
export type SignupStep = 'account' | 'activity' | 'code';

export const EMPTY_ACCOUNT: RegisterFormValues = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  confirm: '',
};

export const EMPTY_COURIER: CourierFieldValues = {
  vehicle: null,
  neighbourhood: '',
  neighbourhoodOther: '',
  birthDate: '',
  acceptTerms: false,
};

/** R2, R3: what the step bar says — read as one, « Étape 1 sur 2, Vous ». */
export function signupStepView(step: 'account' | 'activity'): {
  readonly step: 1 | 2;
  readonly progress: string;
  readonly title: string;
  readonly label: string;
} {
  const n = step === 'account' ? 1 : 2;
  const title = step === 'account' ? 'Vous' : 'Votre activité';
  const progress = `Étape ${n} sur 2`;
  return { step: n, progress, title, label: `${progress}, ${title}` };
}

/**
 * R2, R3 (SPEC-029-02 R4): the fields a step checks, in screen order — the
 * focus goes to the first faulty one. « Nom du quartier » only with « Autre ».
 */
export function signupStepFields(
  step: 'account' | 'activity',
  neighbourhood: string,
): readonly CourierSignupField[] {
  if (step === 'account') return SIGNUP_STEP_FIELDS.account;
  return SIGNUP_STEP_FIELDS.courier.filter(
    (field) => field !== 'neighbourhoodOther' || neighbourhood === OTHER_NEIGHBOURHOOD,
  );
}

const ACCOUNT_FIELDS: ReadonlySet<string> = new Set(SIGNUP_STEP_FIELDS.account);
const COURIER_FIELDS: ReadonlySet<string> = new Set(SIGNUP_STEP_FIELDS.courier);

/**
 * Each field's rule, with N'Djamena's date of today (`ndjamenaDate`): the
 * words of `validateRegisterForm` and `validateCourierFields` (R2, R3).
 */
export function signupFieldRule(
  today: string,
): (field: CourierSignupField, values: CourierSignupValues) => string | null {
  return (field, values) => {
    if (ACCOUNT_FIELDS.has(field)) {
      return validateRegisterForm(values.account)[field as RegisterField] ?? null;
    }
    return validateCourierFields(values.courier, today)[field as CourierField] ?? null;
  };
}

/**
 * R8, SC10: where « Retour » goes — the code back to « Votre activité », that
 * one back to « Vous », and « Vous » back to the sign-in. Nothing typed is
 * dropped: the values stay with the screen.
 */
export function signupBack(step: SignupStep): SignupStep | 'login' {
  if (step === 'code') return 'activity';
  if (step === 'activity') return 'account';
  return 'login';
}

/**
 * SC06 and « Erreurs »: the step a refusal of `POST /auth/register` reopens —
 * « Vous » when one of its fields was refused (a number that has an account),
 * « Votre activité » for one of its own (age, neighbourhood), or null when the
 * refusal is about no field (it shows at the top of the step on screen).
 */
export function stepOfRefusal(fields: FieldErrors<SignupField>): 'account' | 'activity' | null {
  const refused = Object.keys(fields).filter((field) => fields[field as SignupField]);
  if (refused.some((field) => ACCOUNT_FIELDS.has(field))) return 'account';
  if (refused.some((field) => COURIER_FIELDS.has(field))) return 'activity';
  return null;
}

/** The refused fields that belong to the courier's sign-up (`signupFieldErrors` knows a restaurant's too). */
export function courierFieldErrors(
  fields: FieldErrors<SignupField>,
): FieldErrors<CourierSignupField> {
  const own: FieldErrors<CourierSignupField> = {};
  for (const field of [...SIGNUP_STEP_FIELDS.account, ...SIGNUP_STEP_FIELDS.courier]) {
    const message = fields[field];
    if (message) own[field] = message;
  }
  return own;
}

/** R5: the title of the screen after the right code — the tick is drawn next to it, never an emoji. */
export const ACCOUNT_CREATED_TITLE = 'Compte livreur créé';
export const COMPLETE_DOSSIER = 'Compléter mon dossier';

/** R5 (FEAT-046-Q06): each item of the dossier, as the sentence names it. */
const ITEM_WORDS: Readonly<Record<CourierItem, string>> = {
  face: 'photo',
  id_card: 'pièce d’identité',
  driving_licence: 'permis',
  vehicle_papers: 'papiers du véhicule',
  mobile_money: 'Mobile Money',
  emergency_contact: 'contact en cas d’urgence',
};

/**
 * R5, SC11: what remains to do, for the vehicle chosen — the dossier's own
 * list (`courierApplicationItems`): six items for a moto or a car, four for a
 * bicycle or on foot.
 */
export function accountCreatedText(vehicle: CourierVehicle): string {
  const words = courierApplicationItems(vehicle).map((item) => ITEM_WORDS[item]);
  const list =
    words.length > 1 ? `${words.slice(0, -1).join(', ')} et ${words[words.length - 1]}` : words[0];
  return `Pour recevoir des courses, complétez votre dossier : ${list}. DJAFAT vérifie, puis vous valide.`;
}

/** R3: under « Créer mon compte ». */
export const CODE_NOTICE = 'Un code de confirmation sera envoyé à votre adresse e-mail.';
