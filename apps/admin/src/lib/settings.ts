import {
  ApiClientError,
  COMPANY_DOCUMENT_MAX_BYTES,
  COMPANY_DOCUMENT_TYPES,
  DIAL_CODE,
  fieldErrorsFromApi,
  phoneFieldError,
  phoneForField,
  phoneForSending,
  type AdminSettings,
  type CompanyUpdate,
  type ContactSettings,
  type FieldErrors,
  type MobileMoneySetting,
  type MobileMoneyUpdate,
  type OrderRulesSettings,
  type SettingsChange,
} from '@djafat/sdk';
import { adminRefusal } from './refusals';

/**
 * FEAT-030 (SPEC-030-01, SPEC-030-02): the admin « Paramètres » page's logic —
 * how each setting reads, what each form checks, and the request it sends.
 * Pure: the page keeps the state and calls these.
 */

export const NOT_SET = 'à renseigner';
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NUMBER_FR = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
const DAY = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Ndjamena',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const TIME = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Africa/Ndjamena',
  hour: '2-digit',
  minute: '2-digit',
});

/* ── Reading (SPEC-030-01) ───────────────────────────────────────────── */

/** A stored number as people read it: « +235 60 00 00 10 »; another country's as stored. */
export function phoneText(e164: string | null | undefined): string {
  if (!e164) return NOT_SET;
  return e164.startsWith(DIAL_CODE) ? `${DIAL_CODE} ${phoneForField(e164)}` : e164;
}

/** Basis points as a percentage: 100 → « 1 % », 150 → « 1,5 % ». */
export function feeText(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isFinite(bps)) return '—';
  return `${NUMBER_FR.format(bps / 100)} %`;
}

/** A string of whole FCFA: « 500000 » → « 500 000 FCFA »; anything else is never guessed. */
export function amountText(minor: string | null | undefined, missing = '—'): string {
  if (minor === null || minor === undefined) return missing;
  if (!/^\d+$/.test(minor)) return '—';
  return `${NUMBER_FR.format(Number(minor))} FCFA`;
}

/** 900 → « 15 min ». */
export function durationText(seconds: number): string {
  return `${Math.round(seconds / 60)} min`;
}

/** SPEC-030-01 R7: « Modifié le 6 déc. 2026 à 15:02 par Awa Mahamat », N'Djamena time. */
export function changeText(change: SettingsChange | undefined): string | null {
  if (!change) return null;
  const at = new Date(change.at);
  if (Number.isNaN(at.getTime())) return null;
  const who = change.by.fullName?.trim() || 'un administrateur';
  return `Modifié le ${DAY.format(at)} à ${TIME.format(at)} par ${who}`;
}

export interface MobileMoneyView {
  readonly code: string;
  readonly name: string;
  readonly status: 'Actif' | 'Inactif';
  readonly number: string;
  readonly fee: string;
  readonly cap: string;
  readonly apiKey: 'configurée' | 'non configurée';
}

/** SPEC-030-01 R3: one operator's card. */
export function mobileMoneyView(setting: MobileMoneySetting): MobileMoneyView {
  return {
    code: setting.providerCode,
    name: setting.displayName,
    status: setting.enabled ? 'Actif' : 'Inactif',
    number: phoneText(setting.merchantNumber),
    fee: feeText(setting.feeBps),
    cap: amountText(setting.maxAmountMinor, 'sans plafond'),
    apiKey: setting.apiKeyConfigured ? 'configurée' : 'non configurée',
  };
}

/** A text setting, or « à renseigner ». */
export function textOrNotSet(value: string | null | undefined): string {
  return value?.trim() ? value : NOT_SET;
}

/**
 * SPEC-030-01 R8: what a failed reading means — the server has no such route
 * yet (404: the page waits for it), or another error (« Réessayer »).
 */
export function loadOutcome(err: unknown): 'waiting' | 'error' {
  return err instanceof ApiClientError && err.status === 404 ? 'waiting' : 'error';
}

export const LOAD_ERROR = 'Les paramètres n’ont pas pu être chargés.';
export const SAVE_ERROR = 'Les paramètres n’ont pas pu être enregistrés.';
export const WAITING_TEXT =
  'L’enregistrement arrive avec la prochaine version du serveur. En attendant, les réglages restent dans le fichier du serveur.';

/* ── Forms (SPEC-030-02) ─────────────────────────────────────────────── */

const digitsOnly = (value: string) => value.replace(/[\s\u00a0\u202f]/g, '');
const isWhole = (value: string) => /^\d+$/.test(digitsOnly(value));
const orNull = (value: string) => (value.trim() === '' ? null : value.trim());

/** A number put back in a field that shows « +235 »: « 60 00 00 10 ». */
function fieldPhone(e164: string | null): string {
  return e164 ? phoneForField(e164) : '';
}

export interface MobileMoneyForm {
  readonly enabled: boolean;
  readonly merchantNumber: string;
  readonly fee: string;
  readonly cap: string;
}
export type MobileMoneyField = 'merchantNumber' | 'fee' | 'cap';

export function mobileMoneyForm(setting: MobileMoneySetting): MobileMoneyForm {
  return {
    enabled: setting.enabled,
    merchantNumber: fieldPhone(setting.merchantNumber),
    fee: setting.feeBps === null ? '' : NUMBER_FR.format(setting.feeBps / 100),
    cap: setting.maxAmountMinor === null ? '' : NUMBER_FR.format(Number(setting.maxAmountMinor)),
  };
}

/** « 1,5 » or « 1.5 » → 1.5; null when it is not a fee between 0 and 100 with two decimals at most. */
function parseFee(value: string): number | null {
  const normalised = digitsOnly(value).replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(normalised)) return null;
  const fee = Number(normalised);
  return fee >= 0 && fee <= 100 ? fee : null;
}

export function mobileMoneyErrors(values: MobileMoneyForm): FieldErrors<MobileMoneyField> {
  const errors: FieldErrors<MobileMoneyField> = {};
  if (values.merchantNumber.trim() === '') {
    if (values.enabled) errors.merchantNumber = 'Indiquez le numéro marchand.';
  } else {
    const message = phoneFieldError(values.merchantNumber, 'mobile_money');
    if (message) errors.merchantNumber = message;
  }
  if (values.fee.trim() !== '' && parseFee(values.fee) === null) {
    errors.fee = 'Indiquez des frais entre 0 et 100 %.';
  }
  if (values.cap.trim() !== '' && (!isWhole(values.cap) || Number(digitsOnly(values.cap)) <= 0)) {
    errors.cap = 'Le plafond est un nombre entier de FCFA (ex. 500000).';
  }
  return errors;
}

/** SPEC-030-02 R3: international number, basis points, a string of FCFA; empty → null. */
export function mobileMoneyRequest(values: MobileMoneyForm): MobileMoneyUpdate {
  const fee = values.fee.trim() === '' ? null : parseFee(values.fee);
  return {
    enabled: values.enabled,
    merchantNumber:
      values.merchantNumber.trim() === '' ? null : phoneForSending(values.merchantNumber),
    feeBps: fee === null ? null : Math.round(fee * 100),
    maxAmountMinor: values.cap.trim() === '' ? null : String(Number(digitsOnly(values.cap))),
  };
}

/**
 * SPEC-030-02 R4: the warning shown while the merchant number differs from the
 * one in use — it receives every customer's money — with the previous number.
 */
export function merchantNumberWarning(
  setting: MobileMoneySetting,
  values: MobileMoneyForm,
): string | null {
  if (values.merchantNumber.trim() === '') return null;
  if (phoneFieldError(values.merchantNumber, 'mobile_money')) return null;
  const typed = phoneForSending(values.merchantNumber);
  if (typed === setting.merchantNumber) return null;
  const before = setting.merchantNumber ? ` Avant : ${phoneText(setting.merchantNumber)}.` : '';
  return `Ce numéro reçoit l’argent de tous les clients qui paient par ${setting.displayName} : vérifiez-le deux fois.${before}`;
}

export interface CompanyForm {
  readonly legalName: string;
  readonly address: string;
  readonly phone: string;
  readonly email: string;
  readonly rccmNumber: string;
  readonly nifNumber: string;
}
export type CompanyField = keyof CompanyForm;

export function companyForm(settings: AdminSettings['company']): CompanyForm {
  return {
    legalName: settings.legalName ?? '',
    address: settings.address ?? '',
    phone: settings.phone?.startsWith(DIAL_CODE)
      ? fieldPhone(settings.phone)
      : (settings.phone ?? ''),
    email: settings.email ?? '',
    rccmNumber: settings.rccmNumber ?? '',
    nifNumber: settings.nifNumber ?? '',
  };
}

const REGISTRY_SHAPE = /^[\p{L}\p{N} ./-]{1,40}$/u;
const REGISTRY_MESSAGE =
  'Lettres, chiffres, espaces, « / », « - » et « . », 40 caractères au plus.';

export function companyErrors(values: CompanyForm): FieldErrors<CompanyField> {
  const errors: FieldErrors<CompanyField> = {};
  if (values.legalName.trim() === '') errors.legalName = 'Indiquez la raison sociale.';
  else if (values.legalName.trim().length > 120) errors.legalName = 'Au plus 120 caractères.';
  if (values.address.trim().length > 200) errors.address = 'Au plus 200 caractères.';
  if (values.phone.trim() !== '') {
    const message = phoneFieldError(values.phone, 'contact');
    if (message) errors.phone = message;
  }
  if (values.email.trim() !== '' && !EMAIL_SHAPE.test(values.email.trim())) {
    errors.email = 'Adresse e-mail invalide.';
  }
  for (const field of ['rccmNumber', 'nifNumber'] as const) {
    if (values[field].trim() !== '' && !REGISTRY_SHAPE.test(values[field].trim())) {
      errors[field] = REGISTRY_MESSAGE;
    }
  }
  return errors;
}

export function companyRequest(values: CompanyForm): CompanyUpdate {
  return {
    legalName: values.legalName.trim(),
    address: orNull(values.address),
    phone: values.phone.trim() === '' ? null : phoneForSending(values.phone),
    email: orNull(values.email)?.toLowerCase() ?? null,
    rccmNumber: orNull(values.rccmNumber),
    nifNumber: orNull(values.nifNumber),
  };
}

export interface OrderRulesForm {
  readonly t1: string;
  readonly t2: string;
  readonly t3: string;
  readonly minutes: string;
}
export type OrderRulesField = keyof OrderRulesForm;

export function orderRulesForm(rules: OrderRulesSettings): OrderRulesForm {
  return {
    t1: NUMBER_FR.format(Number(rules.codCapsMinor.t1)),
    t2: NUMBER_FR.format(Number(rules.codCapsMinor.t2)),
    t3: NUMBER_FR.format(Number(rules.codCapsMinor.t3)),
    minutes: String(Math.round(rules.unpaidOrderTtlSeconds / 60)),
  };
}

export function orderRulesErrors(values: OrderRulesForm): FieldErrors<OrderRulesField> {
  const errors: FieldErrors<OrderRulesField> = {};
  const tiers = ['t1', 't2', 't3'] as const;
  for (const tier of tiers) {
    if (!isWhole(values[tier]))
      errors[tier] = 'Le plafond est un nombre entier de FCFA (ex. 25000).';
  }
  for (const [lower, upper] of [
    ['t1', 't2'],
    ['t2', 't3'],
  ] as const) {
    if (
      !errors[lower] &&
      !errors[upper] &&
      Number(digitsOnly(values[upper])) < Number(digitsOnly(values[lower]))
    ) {
      errors[upper] = 'Chaque palier doit être au moins égal au précédent.';
    }
  }
  const minutes = Number(values.minutes.trim());
  if (!/^\d+$/.test(values.minutes.trim()) || minutes < 5 || minutes > 60) {
    errors.minutes = 'Indiquez un délai entre 5 et 60 minutes.';
  }
  return errors;
}

export function orderRulesRequest(values: OrderRulesForm): OrderRulesSettings {
  const whole = (value: string) => String(Number(digitsOnly(value)));
  return {
    codCapsMinor: { t1: whole(values.t1), t2: whole(values.t2), t3: whole(values.t3) },
    unpaidOrderTtlSeconds: Number(values.minutes.trim()) * 60,
  };
}

export interface ContactsForm {
  readonly whatsappOrderNumber: string;
  readonly callNumber: string;
  readonly supportEmail: string;
}
export type ContactsField = keyof ContactsForm;

export function contactsForm(contacts: ContactSettings): ContactsForm {
  const field = (e164: string | null) =>
    e164?.startsWith(DIAL_CODE) ? fieldPhone(e164) : (e164 ?? '');
  return {
    whatsappOrderNumber: field(contacts.whatsappOrderNumber),
    callNumber: field(contacts.callNumber),
    supportEmail: contacts.supportEmail ?? '',
  };
}

export function contactsErrors(values: ContactsForm): FieldErrors<ContactsField> {
  const errors: FieldErrors<ContactsField> = {};
  for (const field of ['whatsappOrderNumber', 'callNumber'] as const) {
    if (values[field].trim() !== '') {
      const message = phoneFieldError(values[field], 'contact');
      if (message) errors[field] = message;
    }
  }
  if (values.supportEmail.trim() !== '' && !EMAIL_SHAPE.test(values.supportEmail.trim())) {
    errors.supportEmail = 'Adresse e-mail invalide.';
  }
  return errors;
}

export function contactsRequest(values: ContactsForm): ContactSettings {
  const phone = (value: string) => (value.trim() === '' ? null : phoneForSending(value));
  return {
    whatsappOrderNumber: phone(values.whatsappOrderNumber),
    callNumber: phone(values.callNumber),
    supportEmail: orNull(values.supportEmail)?.toLowerCase() ?? null,
  };
}

/** SPEC-030-02 R8: a certificate is checked before it is sent. */
export function documentProblem(file: {
  readonly type: string;
  readonly size: number;
}): string | null {
  const type = file.type.toLowerCase() === 'image/jpg' ? 'image/jpeg' : file.type.toLowerCase();
  const known = (COMPANY_DOCUMENT_TYPES as readonly string[]).includes(type);
  return known && file.size <= COMPANY_DOCUMENT_MAX_BYTES
    ? null
    : 'Le certificat doit être un PDF, une photo JPEG ou PNG, de 5 Mo au plus.';
}

/**
 * SPEC-030-02 R7: where a refused saving goes — a validation error (422,
 * `details[].path`) under its field, another at the top of the form, with the
 * server's words when it gives them.
 */
export function serverProblems<F extends string>(
  err: unknown,
  fields: readonly F[],
): { readonly fields: FieldErrors<F>; readonly general: string | null } {
  const mapped = fieldErrorsFromApi(err, fields, SAVE_ERROR);
  const general =
    mapped.general === SAVE_ERROR && err instanceof ApiClientError && err.status !== 422
      ? `${SAVE_ERROR} ${adminRefusal(err, '')}`.trim()
      : mapped.general;
  return { fields: mapped.fields, general };
}
