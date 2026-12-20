import { LAUNCH_PHONE_MARKET, phoneKind, readPhoneInput } from '@djafat/core';
import { accountErrorMessage, type FieldErrors } from './account-form.js';
import type { Address } from './addresses.js';
import { ApiClientError } from './http.js';

/**
 * FEAT-044 (SPEC-044-01): an address the courier can use — a quartier, a
 * landmark picked from the list or a position, and a Chad number to call.
 * Shared by the address form and the address list (and, later, the mobile
 * app); the words live here, never in a page. Pure: no request, no state.
 *
 * The server still accepts an incomplete address (B-87): only the site
 * applies this rule for now.
 */

/** SPEC-044-01 R1: what an address needs, in screen order. */
export type AddressRequirement = 'quartier' | 'place' | 'recipientPhone';
export const ADDRESS_REQUIREMENTS: readonly AddressRequirement[] = [
  'quartier',
  'place',
  'recipientPhone',
];

/** What the rule reads of the address form. */
export interface AddressRuleValues {
  readonly quartier: string;
  /** A landmark picked from the list (`GET /landmarks`), or null. */
  readonly landmarkId: string | null;
  /** What is typed in « Repère proche ». */
  readonly landmarkName: string;
  /** A position taken with « Utiliser ma position », or already saved for the edited address. */
  readonly hasPosition: boolean;
  readonly recipientPhone: string;
}

/** SPEC-044-01 R2, SPEC-044-02 R3, R4, R6: the words of the rule (FEAT-044-Q12). */
export const ADDRESS_MESSAGES = {
  quartierMissing: 'Indiquez le quartier.',
  placeMissing: 'Choisissez un repère dans la liste, ou touchez « Utiliser ma position ».',
  placeNotPicked:
    'Choisissez ce repère dans la liste proposée, ou touchez « Utiliser ma position ».',
  phoneMissing: 'Indiquez le numéro du destinataire.',
  phoneInvalid: 'Numéro invalide : 8 chiffres (ex. 66 12 34 56).',
  phoneNotChad:
    'Le numéro du destinataire est un numéro du Tchad : il commence par +235 (ex. 66 12 34 56).',
  savedPosition: 'Une position est déjà enregistrée pour cette adresse.',
  serverField: 'Ce texte n’est pas accepté : vérifiez-le.',
  serverPhone: 'Le numéro n’est pas accepté : 8 chiffres (ex. 66 12 34 56).',
  serverLandmark: 'Ce repère n’est plus proposé : choisissez-en un autre.',
  serverPosition: 'Position invalide : touchez de nouveau « Utiliser ma position ».',
  gone: 'Cette adresse n’existe plus — la liste va se mettre à jour.',
  notSaved: 'Impossible d’enregistrer cette adresse pour le moment. Réessayez.',
} as const;

/** SPEC-044-02 R3: the help line when the landmark search found nothing for `text`. */
export function noLandmarkFoundText(text: string): string {
  return `Aucun repère connu pour « ${text.trim()} » : choisissez-en un autre, ou utilisez votre position.`;
}

/**
 * SPEC-044-01 R3: the recipient's number — read as a number to call (Arabic
 * digits, « +235 », « 00235 », spaces), then refused when it belongs to
 * another country. A Chad fixed line is accepted: the courier calls it, no
 * SMS goes to it (FEAT-044-Q10).
 */
export function recipientPhoneError(value: string): string | null {
  const read = readPhoneInput(value, LAUNCH_PHONE_MARKET, 'contact');
  if (!read.ok) {
    return read.reason === 'empty' ? ADDRESS_MESSAGES.phoneMissing : ADDRESS_MESSAGES.phoneInvalid;
  }
  return phoneKind(read.e164, LAUNCH_PHONE_MARKET) === 'foreign'
    ? ADDRESS_MESSAGES.phoneNotChad
    : null;
}

/** SPEC-044-01 R1, R2: the message of one requirement for the form's values, or null (a `FieldRule`). */
export function addressRequirementError(
  field: AddressRequirement,
  values: AddressRuleValues,
): string | null {
  switch (field) {
    case 'quartier':
      return values.quartier.trim() === '' ? ADDRESS_MESSAGES.quartierMissing : null;
    case 'place':
      if (values.landmarkId || values.hasPosition) return null;
      return values.landmarkName.trim() === ''
        ? ADDRESS_MESSAGES.placeMissing
        : ADDRESS_MESSAGES.placeNotPicked;
    case 'recipientPhone':
      return recipientPhoneError(values.recipientPhone);
  }
}

/** What the rule reads of a saved address. */
export type SavedAddressFields = Pick<Address, 'quartier' | 'lat' | 'lng' | 'recipientPhone'> & {
  readonly landmarkId?: string | null | undefined;
};

/**
 * SPEC-044-01 R4, R5: what a saved address lacks, in screen order — empty
 * when it follows the rule. Any saved position counts (FEAT-044-Q11): the
 * phone's, or the one the server set from a picked landmark.
 */
export function addressGaps(address: SavedAddressFields): readonly AddressRequirement[] {
  const gaps: AddressRequirement[] = [];
  if (!address.quartier?.trim()) gaps.push('quartier');
  const hasPosition = address.lat !== null && address.lng !== null;
  if (!address.landmarkId && !hasPosition) gaps.push('place');
  if (recipientPhoneError(address.recipientPhone ?? '') !== null) gaps.push('recipientPhone');
  return gaps;
}

const GAP_WORDS: Readonly<Record<AddressRequirement, string>> = {
  quartier: 'le quartier',
  place: 'un repère ou la position',
  recipientPhone: 'le téléphone',
};

/** SPEC-044-01 R5: « Manque : le quartier, un repère ou la position, le téléphone », or null. */
export function addressGapsText(gaps: readonly AddressRequirement[]): string | null {
  return gaps.length === 0 ? null : `Manque : ${gaps.map((g) => GAP_WORDS[g]).join(', ')}`;
}

/** The fields of the address form a server error can point at (`place` = « Repère proche »). */
export type AddressFormField =
  | 'label'
  | 'quartier'
  | 'street'
  | 'place'
  | 'recipientPhone'
  | 'doorHint'
  | 'landmark'
  | 'instructions';

/** The server's field names (`addresses.schema.ts`) → the form's field, and its words. */
const SERVER_FIELDS: Readonly<Record<string, readonly [AddressFormField, string]>> = {
  label: ['label', ADDRESS_MESSAGES.serverField],
  quartier: ['quartier', ADDRESS_MESSAGES.serverField],
  street: ['street', ADDRESS_MESSAGES.serverField],
  landmark: ['landmark', ADDRESS_MESSAGES.serverField],
  instructions: ['instructions', ADDRESS_MESSAGES.serverField],
  doorHint: ['doorHint', ADDRESS_MESSAGES.serverField],
  recipientPhone: ['recipientPhone', ADDRESS_MESSAGES.serverPhone],
  landmarkId: ['place', ADDRESS_MESSAGES.serverLandmark],
  landmarkRelation: ['place', ADDRESS_MESSAGES.serverLandmark],
  coordinates: ['place', ADDRESS_MESSAGES.serverPosition],
  gpsAccuracyM: ['place', ADDRESS_MESSAGES.serverPosition],
};

/** A detail's first path segment: the filter sends `'a.b'` or `['a', 'b']`. */
function detailField(path: unknown): string | undefined {
  if (typeof path === 'string') return path.split('.')[0];
  if (Array.isArray(path) && typeof path[0] === 'string') return path[0];
  return undefined;
}

/**
 * SPEC-044-02 R6 (FEAT-044-Q17): where a server error goes in the address
 * form, in French — its field, or the message at the top. The server's own
 * text (English) is never shown.
 */
export function addressErrorsFromApi(err: unknown): {
  readonly fields: FieldErrors<AddressFormField>;
  readonly general: string | null;
  readonly code: string | null;
} {
  if (!(err instanceof ApiClientError)) {
    return { fields: {}, general: ADDRESS_MESSAGES.notSaved, code: null };
  }
  const code = err.code;
  if (code === 'VALIDATION_ERROR') {
    const fields: FieldErrors<AddressFormField> = {};
    if (Array.isArray(err.details)) {
      for (const detail of err.details as Array<{ path?: unknown }>) {
        const known = SERVER_FIELDS[detailField(detail.path) ?? ''];
        if (known) fields[known[0]] ??= known[1];
      }
    }
    return Object.keys(fields).length > 0
      ? { fields, general: null, code }
      : { fields: {}, general: ADDRESS_MESSAGES.notSaved, code };
  }
  if (code === 'INVALID_LOCATION') {
    return { fields: { place: ADDRESS_MESSAGES.serverPosition }, general: null, code };
  }
  if (code === 'NOT_FOUND') return { fields: {}, general: ADDRESS_MESSAGES.gone, code };
  return { fields: {}, general: accountErrorMessage(err, ADDRESS_MESSAGES.notSaved), code };
}
