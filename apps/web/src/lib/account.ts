/**
 * Account screens of the site (FEAT-020): the logic shared with the mobile
 * app (`@djafat/sdk` account-form — same fields, rules, messages), plus the
 * site's own navigation rules. Pure.
 */
export {
  OTHER_NEIGHBOURHOOD,
  restaurantSignupFields,
  signupFieldErrors,
  signupDoneText,
  validateRestaurantFields,
  type RestaurantField,
  type RestaurantFieldValues,
  COMING_SOON,
  DIAL_CODE,
  RESEND_COOLDOWN_SECONDS,
  accountErrorMessage,
  channelButtons,
  emailSuggestionFor,
  emailSuggestionText,
  emailTypoCheck,
  fieldErrorsFromApi,
  maskEmail,
  passwordSectionMode,
  personNameError,
  phoneFieldError,
  phoneFieldShowsDialCode,
  phoneSectionState,
  smsPhoneError,
  validateNewPassword,
  validateRegisterForm,
  type ChannelButton,
  type FieldErrors,
  type PasswordSectionMode,
  type PhoneSectionState,
  type RegisterField,
  type RegisterFormValues,
  // FEAT-029 (SPEC-029-01 to 04): the sign-in and sign-up helpers, and when messages show.
  SIGNUP_STEP_FIELDS,
  SUMMARY_MIN_FIELDS,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  codeFromInput,
  groupPhoneInput,
  loginEmailError,
  loginPasswordError,
  messageOf,
  passwordChecklist,
  problemsTitle,
  whatsappHelpHref,
  withServerErrors,
  type FieldChecks,
  type PasswordRule,
} from '@djafat/sdk';
import {
  accountTypeFromQuery,
  registrationRequest,
  signupDoneText,
  type CourierFieldValues,
  type RegisterFormValues,
  type RegistrationRequest,
  type RestaurantFieldValues,
} from '@djafat/sdk';

/**
 * FEAT-046 (SPEC-046-03): the sign-ups the site still makes — a customer's, and a restaurant's from
 * the restaurant console's link until F-87 moves it there. The courier signs up in the courier app
 * (SPEC-046-01).
 */
export type SiteSignupType = 'customer' | 'restaurant';

/**
 * SPEC-046-03 R1, R3: `?inscription=restaurant` opens the restaurant's two steps; anything else —
 * `livreur` included, the courier app's old link — the customer's form (FEAT-045, SPEC-045-01 R2).
 */
export function siteSignupType(query: unknown): SiteSignupType {
  return accountTypeFromQuery(query) === 'restaurant' ? 'restaurant' : 'customer';
}

/** The courier's part of the SDK's request: never filled on the site (SPEC-046-03 R4). */
const NO_COURIER: CourierFieldValues = {
  vehicle: null,
  neighbourhood: '',
  neighbourhoodOther: '',
  birthDate: '',
  acceptTerms: false,
};

/**
 * `POST /auth/register`'s body for the site's sign-ups: the SDK's, which the apps share — a
 * customer's four fields (SPEC-022-01-SC03), a restaurant's with its type and fields.
 */
export function siteRegistrationRequest(
  type: SiteSignupType,
  account: RegisterFormValues,
  restaurant: RestaurantFieldValues,
): RegistrationRequest {
  return registrationRequest(type, account, NO_COURIER, restaurant);
}

/** The account page (FEAT-020-Q04). */
export const COMPTE_PATH = '/compte';

/** The URL parser silently drops tabs and line breaks and reads `\\` as `/`. */
function hasControlOrBackslash(value: string): boolean {
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code < 0x20 || code === 0x7f || char === '\\') return true;
  }
  return false;
}

const LOCAL_ORIGIN = 'http://djafat.invalid';

/**
 * Where to go after logging in (SPEC-020-10 R4): an internal path only — never
 * `//host` or a full URL, which would send the customer to another site. The
 * target is resolved the way the browser will resolve it (`/\t/evil.example`
 * becomes `https://evil.example/` once the tab is dropped), and only a path
 * that stays on our own origin is kept (review FEAT-020 #1).
 */
export function safeRedirect(target: string | null | undefined): string {
  if (!target || !target.startsWith('/') || hasControlOrBackslash(target)) return '/';
  let url: URL;
  try {
    url = new URL(target, LOCAL_ORIGIN);
  } catch {
    return '/';
  }
  if (url.origin !== LOCAL_ORIGIN) return '/';
  const path = url.pathname + url.search + url.hash;
  // Review 2: normalising dot segments can turn `/..//x` into `//x`, another site.
  if (path.startsWith('//') || new URL(path, LOCAL_ORIGIN).origin !== LOCAL_ORIGIN) return '/';
  return path;
}

/** `/compte`, keeping a safe `redirect` (SPEC-020-07: the old `/connexion?redirect=X`). */
export function compteHref(redirect: string | null | undefined, tab?: 'inscription'): string {
  const params = new URLSearchParams();
  if (tab) params.set('onglet', tab);
  const safe = safeRedirect(redirect);
  if (safe !== '/') params.set('redirect', safe);
  const query = params.toString();
  return query ? `${COMPTE_PATH}?${query}` : COMPTE_PATH;
}

/**
 * FEAT-042 (SPEC-042-04-SC03): the sign-up's title as the site shows it — without the SDK's leading
 * emoji (« ✅ Compte restaurant créé »), the site drawing its own check. The Expo app keeps the SDK's
 * text as it is. FEAT-046 (SPEC-046-03 R4): the restaurant's only — the courier's is in its app.
 */
export function signupDoneTitle(restaurantName: string): string {
  return signupDoneText('restaurant', restaurantName).title.replace(
    /^\p{Extended_Pictographic}\uFE0F?\s*/u,
    '',
  );
}
