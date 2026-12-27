import {
  maskEmail,
  phoneForField,
  registrationRequest,
  signupFieldErrors,
  type CourierFieldValues,
  type FieldErrors,
  type RegisterField,
  type RegisterFormValues,
  type RegistrationRequest,
  type RestaurantFieldValues,
  type SignedIn,
  type SignOutResult,
} from '@djafat/sdk';

/**
 * FEAT-047 (SPEC-047-01, F-88): « Créer un compte » in the admin console. The
 * API has no team account: the console creates an ordinary DJAFAT account
 * (a customer's request), closes at once the session the server opened, and
 * keeps nothing of it — an administrator then gives the account its role.
 */

export const SIGNUP_PATH = '/signup';
export const LOGIN_PATH = '/login';

/** The words of the page (R1 to R8), with the console's typographic apostrophe. */
export const SIGNUP_TEXTS = {
  title: 'Créer un compte',
  intro: 'Pour l’équipe DJAFAT. Un administrateur donne ensuite l’accès à la console.',
  submit: 'Créer mon compte',
  hint: 'Un code de confirmation sera envoyé à votre adresse e-mail.',
  noAccount: 'Pas encore de compte ?',
  createAccount: 'Créer un compte',
  haveAccount: 'Déjà un compte ?',
  signIn: 'Se connecter',
  codeTitle: 'Vérifiez votre e-mail',
  verify: 'Vérifier',
  resend: 'Renvoyer le code',
  resendIn: (seconds: number) => `Renvoyer le code (dans ${seconds} s)`,
  resent: 'Un nouveau code vient de partir.',
  changeEmail: 'Modifier l’adresse e-mail',
  created: 'Compte créé',
  backToLogin: 'Retour à la connexion',
  phoneTaken:
    'Ce numéro a déjà un compte DJAFAT : inutile d’en créer un autre. Donnez ce numéro à un administrateur.',
  emailTaken:
    'Cette adresse a déjà un compte DJAFAT : inutile d’en créer un autre. Donnez le numéro de ce compte à un administrateur.',
  sendFailed: 'L’inscription n’a pas pu être envoyée.',
  codeFailed: 'Impossible d’envoyer le code.',
} as const;

/** R6: the code step's sentence, the address masked. */
export function codeIntro(email: string): string {
  return `Entrez le code à 6 chiffres envoyé à ${maskEmail(email)} (valable 5 min).`;
}

/**
 * R8: what the person does next — give the number, written as the fields write it. In parts, so
 * that the page keeps the number, and the page's name in its « », each on one line: a number cut
 * in two is misread, a « left alone at the end of a line is lost.
 */
export function createdParts(phone: string): {
  readonly before: string;
  readonly number: string;
  readonly between: string;
  readonly place: string;
  readonly end: string;
} {
  return {
    before:
      'Pour ouvrir la console, un administrateur DJAFAT doit donner un rôle à ce compte. Donnez-lui son numéro de téléphone : ',
    number: phoneForField(phone),
    between: '. Il le retrouve dans ',
    place: '« Utilisateurs »',
    end: '.',
  };
}

/** R8: the whole sentence. */
export function createdText(phone: string): string {
  const { before, number, between, place, end } = createdParts(phone);
  return `${before}${number}${between}${place}${end}`;
}

/** R3: the five fields of the form, in screen order (the problems at the top follow it). */
export const SIGNUP_FIELDS: readonly RegisterField[] = [
  'fullName',
  'phone',
  'email',
  'password',
  'confirm',
];

/** A customer's request carries neither: never filled in the console. */
const NO_COURIER: CourierFieldValues = {
  vehicle: null,
  neighbourhood: '',
  neighbourhoodOther: '',
  birthDate: '',
  acceptTerms: false,
};
const NO_RESTAURANT: RestaurantFieldValues = {
  restaurantName: '',
  neighbourhood: '',
  neighbourhoodOther: '',
  acceptTerms: false,
};

/** R4: `POST /auth/register`'s body — a customer's, the SDK's request the apps share. */
export function signupRequest(values: RegisterFormValues): RegistrationRequest {
  return registrationRequest('customer', values, NO_COURIER, NO_RESTAURANT);
}

/**
 * R5: where a refusal of `POST /auth/register` goes. A number or an address
 * that already has an account says so under its field — in the console's
 * words: no « connectez-vous » here, the person gives the number to an
 * administrator (FEAT-047-Q07); any other refused field in the SDK's words
 * (`signupFieldErrors`); the rest at the top, in its real cause.
 */
export function signupRefusal(err: unknown): {
  readonly fields: FieldErrors<RegisterField>;
  readonly general: string | null;
  readonly code: string | null;
} {
  const mapped = signupFieldErrors(err, SIGNUP_TEXTS.sendFailed);
  const fields: FieldErrors<RegisterField> = {};
  for (const field of SIGNUP_FIELDS) {
    const message = mapped.fields[field];
    if (message) fields[field] = message;
  }
  if (mapped.code === 'PHONE_ALREADY_USED' && fields.phone) fields.phone = SIGNUP_TEXTS.phoneTaken;
  if (mapped.code === 'EMAIL_ALREADY_USED' && fields.email) fields.email = SIGNUP_TEXTS.emailTaken;
  const general =
    Object.keys(fields).length > 0 ? null : (mapped.general ?? SIGNUP_TEXTS.sendFailed);
  return { fields, general, code: mapped.code };
}

/**
 * R7, R9: the right code made the account and the server opened a session —
 * the console closes it at once with ITS token (never the stored one: a
 * console session already kept in this browser stays as it is) and stores no
 * token and no user. The device token is kept, as « Se souvenir de cet
 * appareil » does: the first sign-in here asks no code. A closing that fails
 * changes nothing: « Compte créé » follows all the same.
 */
export async function finishSignup(
  result: Pick<SignedIn, 'access' | 'user' | 'deviceToken'>,
  deps: {
    readonly closeSession: (accessToken: string) => Promise<SignOutResult>;
    readonly setDeviceToken: (token: string) => void;
  },
): Promise<{ readonly phone: string }> {
  if (result.deviceToken) deps.setDeviceToken(result.deviceToken);
  try {
    await deps.closeSession(result.access);
  } catch {
    // `closeSession` never throws; a fake or a future change must not stop « Compte créé ».
  }
  return { phone: result.user.phone };
}
