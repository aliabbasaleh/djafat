import {
  phoneForField,
  phoneForSending,
  recipientPhoneError,
  type Address,
  type AddressInput,
  type AddressRuleValues,
  type LandmarkRelation,
} from '@djafat/sdk';

/**
 * FEAT-044: the values of the address form (`/adresses`), from an address or
 * for a new one, and back to the request. Client logic, no rendering.
 */
export interface AddressFormValues {
  readonly label: string;
  readonly recipientPhone: string;
  readonly quartier: string;
  readonly street: string;
  readonly landmark: string;
  readonly instructions: string;
  // FEAT-018
  readonly landmarkId: string | null;
  readonly landmarkName: string;
  readonly landmarkRelation: LandmarkRelation;
  readonly doorHint: string;
  /** A position taken now with « Utiliser ma position ». */
  readonly coordinates: {
    readonly lat: number;
    readonly lng: number;
    readonly accuracyM: number;
  } | null;
  /** SPEC-044-02 R4: the edited address already has a position (never sent back). */
  readonly savedPosition: boolean;
}

const EMPTY: AddressFormValues = {
  label: '',
  recipientPhone: '',
  quartier: '',
  street: '',
  landmark: '',
  instructions: '',
  landmarkId: null,
  landmarkName: '',
  landmarkRelation: 'near',
  doorHint: '',
  coordinates: null,
  savedPosition: false,
};

/**
 * SPEC-044-02 R7: a new address starts with the account's number, grouped
 * (« 66 00 00 01 »), when it is a Chad number; otherwise empty (FEAT-044-Q16).
 */
export function newAddressValues(accountPhone: string | null | undefined): AddressFormValues {
  const grouped = phoneForField(accountPhone);
  return {
    ...EMPTY,
    recipientPhone: grouped && recipientPhoneError(grouped) === null ? grouped : '',
  };
}

/** SPEC-044-02 R4, R7: an address opened by « Modifier » — its own number, grouped; its saved position. */
export function editAddressValues(address: Address): AddressFormValues {
  return {
    label: address.label ?? '',
    recipientPhone: phoneForField(address.recipientPhone),
    quartier: address.quartier ?? '',
    street: address.street ?? '',
    landmark: address.landmark ?? '',
    instructions: address.instructions ?? '',
    landmarkId: address.landmarkId ?? null,
    landmarkName: address.landmarkName ?? '',
    landmarkRelation: address.landmarkRelation ?? 'near',
    doorHint: address.doorHint ?? '',
    coordinates: null,
    savedPosition: address.lat !== null && address.lng !== null,
  };
}

/** What SPEC-044-01's rule reads of the form. */
export function ruleValues(values: AddressFormValues): AddressRuleValues {
  return {
    quartier: values.quartier,
    landmarkId: values.landmarkId,
    landmarkName: values.landmarkName,
    hasPosition: values.coordinates !== null || values.savedPosition,
    recipientPhone: values.recipientPhone,
  };
}

/**
 * SPEC-044-03 R1 (FEAT-044-Q20): the same values as at the opening — what is
 * saved is compared (trimmed text, the number as sent), so typing the opening
 * value again is no change; a position taken is one. The text typed in
 * « Repère proche » counts too, even before a landmark is picked: it is typed.
 */
export function sameAddressValues(a: AddressFormValues, b: AddressFormValues): boolean {
  const texts = [
    'label',
    'quartier',
    'street',
    'landmarkName',
    'landmark',
    'instructions',
    'doorHint',
  ] as const;
  return (
    texts.every((key) => a[key].trim() === b[key].trim()) &&
    phoneForSending(a.recipientPhone) === phoneForSending(b.recipientPhone) &&
    a.landmarkId === b.landmarkId &&
    (a.landmarkId === null || a.landmarkRelation === b.landmarkRelation) &&
    a.coordinates?.lat === b.coordinates?.lat &&
    a.coordinates?.lng === b.coordinates?.lng
  );
}

/**
 * The request (`POST`/`PATCH /users/me/addresses`). Built field-by-field — under
 * `exactOptionalPropertyTypes`, a key present with value `undefined` is not the
 * same as the key being absent. A saved position is not sent back (SPEC-044-02 R4).
 */
export function toAddressInput(values: AddressFormValues, editing: boolean): AddressInput {
  const input: { -readonly [K in keyof AddressInput]?: AddressInput[K] } = {};
  const label = values.label.trim();
  // FEAT-024: the field shows « +235 »; 8 digits typed leave in international format.
  const recipientPhone = phoneForSending(values.recipientPhone);
  const quartier = values.quartier.trim();
  const street = values.street.trim();
  const landmark = values.landmark.trim();
  const instructions = values.instructions.trim();
  if (label) input.label = label;
  if (recipientPhone) input.recipientPhone = recipientPhone;
  if (quartier) input.quartier = quartier;
  if (street) input.street = street;
  if (landmark) input.landmark = landmark;
  // FEAT-045 (SPEC-045-03): emptied while editing, the instructions are erased (the PATCH schema
  // accepts null); a new address never sends null, the create schema refuses it. Label, street and
  // landmark cannot be erased yet: the PATCH schema refuses null and "" for them (owner, B-92).
  if (instructions) input.instructions = instructions;
  else if (editing) input.instructions = null;
  // FEAT-018
  if (values.landmarkId) {
    input.landmarkId = values.landmarkId;
    input.landmarkRelation = values.landmarkRelation;
  } else if (editing) {
    input.landmarkId = null;
  }
  const doorHint = values.doorHint.trim().slice(0, 80);
  if (doorHint) input.doorHint = doorHint;
  else if (editing) input.doorHint = null;
  if (values.coordinates) {
    input.coordinates = { lat: values.coordinates.lat, lng: values.coordinates.lng };
    input.gpsAccuracyM = Math.round(values.coordinates.accuracyM);
  }
  return input;
}
