import {
  OTHER_NEIGHBOURHOOD,
  SIGNUP_STEP_FIELDS,
  becomeRole,
  maskEmail,
  registrationRequest,
  restaurantSignupFields,
  signupFieldErrors,
  validateRegisterForm,
  validateRestaurantFields,
  type BecomeRoleCalls,
  type BecomeRoleOutcome,
  type CourierFieldValues,
  type FieldErrors,
  type RegisterField,
  type RegisterFormValues,
  type RegistrationRequest,
  type RestaurantField,
  type RestaurantFieldValues,
  type RestaurantSignupFields,
} from '@djafat/sdk';
import { hasRestaurantAccess } from './auth-storage';

/**
 * FEAT-048 (SPEC-048-01, SPEC-048-02, F-87): signing up a restaurant in its own console — with a
 * new account (« Inscrire mon restaurant », `/signup`) or with the account that just signed in and
 * has no restaurant yet (« Inscrire mon restaurant avec ce compte »). The rules and most words are
 * the SDK's; this file only says which fields each step shows, where a refusal goes and the
 * console's own sentences. No UI, no storage.
 */

export const SIGNUP_PATH = '/signup';
export const LOGIN_PATH = '/login';
/** FEAT-053 (SPEC-053-02 R2, R3): the restaurants' own texts, in the console. */
export const TERMS_PATH = '/terms';
export const PRIVACY_PATH = '/privacy';
/** « Compléter mon dossier »: the console's home, which opens on the five steps of a new restaurant. */
export const HOME_PATH = '/restaurant';

export const SIGNUP_TEXTS = {
  noAccount: 'Pas encore de compte ?',
  createRestaurant: 'Inscrire mon restaurant',
  haveAccount: 'Déjà un compte ?',
  signIn: 'Se connecter',
  next: 'Continuer',
  back: 'Retour',
  submit: 'Créer mon compte',
  hint: 'Un code de confirmation sera envoyé à votre adresse e-mail.',
  detailsTitle: 'Votre restaurant',
  codeTitle: 'Vérifiez votre e-mail',
  verify: 'Vérifier',
  resend: 'Renvoyer le code',
  resendIn: (seconds: number) => `Renvoyer le code (dans ${seconds} s)`,
  resent: 'Un nouveau code vient de partir.',
  changeEmail: 'Modifier l’adresse e-mail',
  created: 'Compte restaurant créé',
  complete: 'Compléter mon dossier',
  sendFailed: 'L’inscription n’a pas pu être envoyée.',
  codeFailed: 'Impossible d’envoyer le code.',
} as const;

export const BECOME_TEXTS = {
  title: 'Inscrire mon restaurant avec ce compte',
  notYet: 'Ce compte n’a pas encore de restaurant.',
  submit: 'Inscrire mon restaurant',
  cancel: 'Annuler',
  askCode: 'Recevoir le code',
  /** SPEC-048-02 R7: the restaurant registered, the session not renewed for it. */
  relogin: 'Votre restaurant est inscrit : connectez-vous de nouveau pour continuer.',
  sendFailed: 'La demande n’a pas pu être envoyée.',
} as const;

/** SPEC-048-01 R6: the code step's sentence, the address masked. */
export function codeIntro(email: string): string {
  return `Entrez le code à 6 chiffres envoyé à ${maskEmail(email)} (valable 5 min).`;
}

/** SPEC-048-01 R8: what comes next — the restaurant named, its five steps, then DJAFAT's check. */
export function createdText(restaurantName: string): string {
  return `« ${restaurantName} » n’est pas encore visible des clients. Complétez son dossier en 5 étapes : emplacement, horaires, menu, photos, papiers et Mobile Money. DJAFAT vérifie, puis le met en ligne.`;
}

export const EMPTY_ACCOUNT: RegisterFormValues = {
  fullName: '',
  phone: '',
  email: '',
  password: '',
  confirm: '',
};
export const EMPTY_RESTAURANT: RestaurantFieldValues = {
  restaurantName: '',
  neighbourhood: '',
  neighbourhoodOther: '',
  acceptTerms: false,
};

export type SignupStep = 'account' | 'details';
export type RestaurantSignupField = RegisterField | RestaurantField;
export interface RestaurantSignupValues {
  readonly account: RegisterFormValues;
  readonly restaurant: RestaurantFieldValues;
}

/** R2, R3: what the step's bar says. */
export function signupStepView(step: SignupStep): {
  readonly step: 1 | 2;
  readonly progress: string;
  readonly title: string;
} {
  const n = step === 'account' ? 1 : 2;
  return {
    step: n,
    progress: `Étape ${n} sur 2`,
    title: step === 'account' ? 'Vous' : SIGNUP_TEXTS.detailsTitle,
  };
}

/** R3: the restaurant's fields on screen, in order — « Nom du quartier » only with « Autre ». */
export function restaurantFields(neighbourhood: string): readonly RestaurantField[] {
  return SIGNUP_STEP_FIELDS.restaurant.filter(
    (field) => field !== 'neighbourhoodOther' || neighbourhood === OTHER_NEIGHBOURHOOD,
  );
}

/** R2, R3 (SPEC-029-02 R4): the fields a step checks, in screen order. */
export function signupStepFields(
  step: SignupStep,
  neighbourhood: string,
): readonly RestaurantSignupField[] {
  return step === 'account' ? SIGNUP_STEP_FIELDS.account : restaurantFields(neighbourhood);
}

const ACCOUNT_FIELDS: ReadonlySet<string> = new Set(SIGNUP_STEP_FIELDS.account);

/** R4: each field's rule, in the SDK's words. */
export function signupRule(
  field: RestaurantSignupField,
  values: RestaurantSignupValues,
): string | null {
  return ACCOUNT_FIELDS.has(field)
    ? (validateRegisterForm(values.account)[field as RegisterField] ?? null)
    : restaurantRule(field as RestaurantField, values.restaurant);
}

export function restaurantRule(
  field: RestaurantField,
  values: RestaurantFieldValues,
): string | null {
  return validateRestaurantFields(values)[field] ?? null;
}

/** `registrationRequest` takes a courier's fields too; a restaurant sends none of them. */
const NO_COURIER: CourierFieldValues = {
  vehicle: null,
  neighbourhood: '',
  neighbourhoodOther: '',
  birthDate: '',
  acceptTerms: false,
};

/** R5: `POST /auth/register`'s body — the SDK's, a restaurant's type and fields added. */
export function signupRequest(values: RestaurantSignupValues): RegistrationRequest {
  return registrationRequest('restaurant', values.account, NO_COURIER, values.restaurant);
}

/**
 * R5: where a refusal of `POST /auth/register` goes — under its fields, `step` the one to show
 * (« Vous » when one of its fields was refused); about no field of this form, at the top of the
 * step on show (`step` null), in its real cause.
 */
export function signupRefusal(err: unknown): {
  readonly step: SignupStep | null;
  readonly fields: FieldErrors<RestaurantSignupField>;
  readonly general: string | null;
  readonly code: string | null;
} {
  const mapped = signupFieldErrors(err, SIGNUP_TEXTS.sendFailed);
  const fields: FieldErrors<RestaurantSignupField> = {};
  for (const field of [...SIGNUP_STEP_FIELDS.account, ...SIGNUP_STEP_FIELDS.restaurant]) {
    const message = mapped.fields[field];
    if (message) fields[field] = message;
  }
  const refused = Object.keys(fields);
  if (refused.length === 0) {
    return {
      step: null,
      fields,
      general: mapped.general ?? SIGNUP_TEXTS.sendFailed,
      code: mapped.code,
    };
  }
  const step = refused.some((field) => ACCOUNT_FIELDS.has(field)) ? 'account' : 'details';
  return { step, fields, general: null, code: mapped.code };
}

/** R5: the field under which « Se connecter » shows — the number or the address already used. */
export function takenField(code: string | null): 'phone' | 'email' | null {
  if (code === 'PHONE_ALREADY_USED') return 'phone';
  if (code === 'EMAIL_ALREADY_USED') return 'email';
  return null;
}

/**
 * SPEC-048-02 R3 to R7: « Inscrire mon restaurant » with the held session — the SDK's
 * `becomeRole`, with the console's role check and its form's fields.
 */
export function becomeRestaurant(
  calls: BecomeRoleCalls<RestaurantSignupFields>,
  values: RestaurantFieldValues,
): Promise<BecomeRoleOutcome<RestaurantField>> {
  return becomeRole<RestaurantField, RestaurantSignupFields>(
    calls,
    restaurantSignupFields(values),
    {
      hasRole: hasRestaurantAccess,
      fields: SIGNUP_STEP_FIELDS.restaurant,
      fallback: BECOME_TEXTS.sendFailed,
    },
  );
}
