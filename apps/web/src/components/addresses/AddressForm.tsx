'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ADDRESS_MESSAGES,
  ADDRESS_REQUIREMENTS,
  DIAL_CODE,
  addressErrorsFromApi,
  addressRequirementError,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  groupPhoneInput,
  messageOf,
  noLandmarkFoundText,
  problemsTitle,
  type Address,
  type AddressFormField,
  type AddressRequirement,
  type FieldChecks,
  type FieldErrors,
  type Landmark,
  type LandmarkRelation,
  type VoiceNote,
} from '@djafat/sdk';
import { Heading, Stack, Text, cx } from '@djafat/ui';
import { Alert, Button, ErrorSummary, Icon, Input, Select, Textarea } from '@/components/ui-client';
import { VoiceNoteRecorder } from '@/components/VoiceNoteRecorder';
import { focusField, focusFirstInvalid } from '@/components/account/focus';
import { api } from '@/lib/api';
import {
  editAddressValues,
  newAddressValues,
  ruleValues,
  sameAddressValues,
  toAddressInput,
  type AddressFormValues,
} from '@/lib/address-form-values';
import styles from './AddressForm.module.css';

type Field = AddressFormField;

const RELATIONS: ReadonlyArray<[LandmarkRelation, string]> = [
  ['behind', 'Derrière'],
  ['in_front_of', 'Devant'],
  ['next_to', 'À côté de'],
  ['opposite', 'En face de'],
  ['near', 'Près de'],
];

const REQUIRED = new Set<Field>(ADDRESS_REQUIREMENTS);

/** SPEC-044-01: only the three requirements have a rule; the other fields only carry the server's words. */
function rule(field: Field, values: AddressFormValues): string | null {
  return REQUIRED.has(field)
    ? addressRequirementError(field as AddressRequirement, ruleValues(values))
    : null;
}

/** SPEC-029-03 R9 (SPEC-044-02 R7): grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/**
 * FEAT-044 (SPEC-044-02): the address form of `/adresses` — « Nouvelle
 * adresse » or « Modifier l'adresse ». Its messages follow the sign-in rule
 * (FEAT-029): nothing while typing, the message when a typed field is left,
 * everything at sending with the box « N points à corriger ». An address
 * « À compléter » opens with its gaps already flagged (SPEC-044-04 R2).
 *
 * It tells the page whether something typed would be lost (`onDirtyChange`,
 * SPEC-044-03 R1); the page asks before closing it.
 */
export function AddressForm({
  address,
  accountPhone,
  onDirtyChange,
  onCancel,
  onSaved,
  onGone,
  onVoiceNoteRemoved,
}: {
  /** The address opened by « Modifier », or null for a new one. */
  readonly address: Address | null;
  /** The account's number (`StoredUser.phone`), the start of a new address's number. */
  readonly accountPhone: string | null | undefined;
  readonly onDirtyChange: (dirty: boolean) => void;
  readonly onCancel: () => void;
  /** Saved; `notice` when the voice note could not follow the address. */
  readonly onSaved: (notice: string | null) => void;
  /** The address no longer exists: the page reloads its list. */
  readonly onGone: () => void;
  readonly onVoiceNoteRemoved: () => void;
}) {
  const editing = address !== null;
  const [opening] = useState<AddressFormValues>(() =>
    address ? editAddressValues(address) : newAddressValues(accountPhone),
  );
  const [values, setValues] = useState<AddressFormValues>(opening);
  // SPEC-044-04 R2: an address « À compléter » opens as after a refused sending; a new one starts clean.
  const [opened] = useState(() =>
    editing ? checkOnSubmit({}, ADDRESS_REQUIREMENTS, opening, rule) : { checks: {}, problems: [] },
  );
  const flagged = opened.problems.length > 0;
  const [checks, setChecks] = useState<FieldChecks<Field>>(opened.checks);
  const [summaryOn, setSummaryOn] = useState(flagged);
  // SPEC-044-02 R6: the server's words stay until their own field changes.
  const [serverErrors, setServerErrors] = useState<FieldErrors<Field>>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // FEAT-018
  const [suggestions, setSuggestions] = useState<Landmark[]>([]);
  const [noneFound, setNoneFound] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);
  const [pendingNote, setPendingNote] = useState<VoiceNote | null>(null);
  const [hasSavedNote, setHasSavedNote] = useState(address?.hasVoiceNote === true);
  const searchSeq = useRef(0);
  const form = useRef<HTMLFormElement>(null);
  const landmarkBox = useRef<HTMLDivElement>(null);

  // FEAT-044-Q27: the first field, or the first missing one of an address « À compléter ».
  useEffect(() => {
    if (flagged) focusFirstInvalid(form.current);
    else focusField(form.current, '[data-field="label"]');
  }, [flagged]);

  // SPEC-044-03 R1: something typed, a position taken or a note recorded would be lost.
  const dirty = !sameAddressValues(opening, values) || pendingNote !== null;
  const reportDirty = useRef(onDirtyChange);
  reportDirty.current = onDirtyChange;
  useEffect(() => {
    reportDirty.current(dirty);
  }, [dirty]);
  useEffect(() => () => reportDirty.current(false), []);

  // The latest values, also for a position that arrives seconds after its button was touched.
  const latest = useRef(opening);
  function update(field: Field, patch: Partial<AddressFormValues>) {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setValues(next);
    setChecks((c) => checkOnChange(c, field, next, rule));
    setServerErrors((errors) => {
      if (!errors[field]) return errors;
      const rest = { ...errors };
      delete rest[field];
      return rest;
    });
  }
  const left = (field: Field) => setChecks((c) => checkOnBlur(c, field, latest.current, rule));
  const message = (field: Field) => serverErrors[field] ?? messageOf(checks, field);
  const errorProp = (field: Field) => {
    const text = message(field);
    return text ? { error: text } : {};
  };
  const text =
    (field: Exclude<Field, 'place' | 'recipientPhone'>) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      update(field, { [field]: e.target.value });

  /** FEAT-018 — landmark suggestions as the customer types; typing again drops the choice (SPEC-044-02 R3). */
  async function searchLandmarks(typed: string) {
    update('place', { landmarkName: typed, landmarkId: null });
    setNoneFound(null);
    const seq = ++searchSeq.current;
    if (typed.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    try {
      const found = await api.landmarks.search(typed.trim());
      if (seq !== searchSeq.current) return;
      setSuggestions(found);
      setNoneFound(found.length === 0 ? typed : null);
    } catch {
      // The search failed: no suggestion, and no « Aucun repère connu » (we do not know).
      if (seq === searchSeq.current) setSuggestions([]);
    }
  }

  function pickLandmark(l: Landmark) {
    // The field keeps the focus, also when the choice was made with the keyboard (the button leaves).
    form.current?.querySelector<HTMLElement>('[data-field="place"]')?.focus();
    update('place', { landmarkId: l.id, landmarkName: l.name });
    setSuggestions([]);
    setNoneFound(null);
  }

  /** SPEC-044-02 R3: leaving « Repère proche » for one of its suggestions is not leaving it. */
  function leftLandmarkBox(next: EventTarget | null) {
    if (next instanceof Node && landmarkBox.current?.contains(next)) return;
    left('place');
  }

  function useMyPosition() {
    setLocateMsg(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocateMsg('Votre téléphone ne donne pas sa position.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        update('place', {
          coordinates: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyM: pos.coords.accuracy,
          },
        });
        setLocateMsg(`Position enregistrée (précision ± ${Math.round(pos.coords.accuracy)} m).`);
      },
      () => {
        setLocating(false);
        setLocateMsg('Position refusée ou indisponible.');
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  }

  async function playSavedNote() {
    if (!address) return;
    try {
      const note = await api.addresses.getVoiceNote(address.id);
      if (note) void new Audio(`data:${note.mime};base64,${note.dataBase64}`).play();
    } catch {
      setGeneral('Impossible de lire la note vocale.');
    }
  }

  async function removeSavedNote() {
    if (!address) return;
    try {
      await api.addresses.removeVoiceNote(address.id);
      setHasSavedNote(false);
      onVoiceNoteRemoved();
    } catch {
      setGeneral('Impossible de supprimer la note vocale.');
    }
  }

  /** SPEC-044-02 R5, R6: checked first; nothing leaves while a requirement is missing. */
  async function submit() {
    if (saving) return;
    setGeneral(null);
    const result = checkOnSubmit(checks, ADDRESS_REQUIREMENTS, values, rule);
    setChecks(result.checks);
    if (result.problems.length > 0) {
      setSummaryOn(true);
      focusFirstInvalid(form.current);
      return;
    }
    setSummaryOn(false);
    setSaving(true);
    let saved: Address;
    try {
      saved = address
        ? await api.addresses.update(address.id, toAddressInput(values, true))
        : await api.addresses.create(toAddressInput(values, false));
    } catch (err) {
      const mapped = addressErrorsFromApi(err);
      setServerErrors(mapped.fields);
      setGeneral(mapped.general);
      setSaving(false);
      if (mapped.code === 'NOT_FOUND') onGone();
      if (Object.keys(mapped.fields).length > 0) focusFirstInvalid(form.current);
      return;
    }
    let notice: string | null = null;
    if (pendingNote) {
      try {
        await api.addresses.setVoiceNote(saved.id, pendingNote);
      } catch {
        notice = 'Adresse enregistrée, mais la note vocale n’a pas pu être envoyée.';
      }
    }
    reportDirty.current(false);
    onSaved(notice);
  }

  const problems = ADDRESS_REQUIREMENTS.filter((f) => messageOf(checks, f));
  // SPEC-029-02 R5: the form has more than 3 fields, so the box shows after a refused sending.
  const showSummary = summaryOn && problems.length > 0;
  const positionLine =
    locateMsg ??
    (values.savedPosition && !values.coordinates ? ADDRESS_MESSAGES.savedPosition : null);

  return (
    <form
      ref={form}
      className={cx(styles['form'])}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Stack gap="md">
        <Heading level={2} size="h3">
          {editing ? 'Modifier l’adresse' : 'Nouvelle adresse'}
        </Heading>
        {general && <Alert tone="danger">{general}</Alert>}
        {showSummary && (
          <ErrorSummary
            title={problemsTitle(problems.length)}
            items={problems.map((f) => ({
              key: f,
              message: messageOf(checks, f) ?? '',
              onSelect: () => focusField(form.current, `[data-field="${f}"]`),
            }))}
          />
        )}
        <Input
          label="Nom de l’adresse (facultatif)"
          placeholder="ex. Domicile, Bureau"
          data-field="label"
          value={values.label}
          maxLength={100}
          onChange={text('label')}
          {...errorProp('label')}
        />

        <fieldset className={cx(styles['group'])}>
          <legend className={cx(styles['legend'])}>Où</legend>
          <Input
            label="Quartier"
            data-field="quartier"
            value={values.quartier}
            maxLength={200}
            autoComplete="off"
            onChange={text('quartier')}
            onBlur={() => left('quartier')}
            {...errorProp('quartier')}
          />
          <Input
            label="Rue (facultatif)"
            data-field="street"
            value={values.street}
            maxLength={200}
            onChange={text('street')}
            {...errorProp('street')}
          />
          <div
            ref={landmarkBox}
            className={cx(styles['landmarkBox'])}
            onBlur={(e) => leftLandmarkBox(e.relatedTarget)}
          >
            <Input
              label="Repère proche"
              helpText="Tapez un lieu connu : mosquée, marché, rond-point…"
              data-field="place"
              value={values.landmarkName}
              onChange={(e) => void searchLandmarks(e.target.value)}
              autoComplete="off"
              aria-autocomplete="list"
              {...(suggestions.length > 0 ? { 'aria-controls': 'landmark-suggestions' } : {})}
              {...errorProp('place')}
            />
            {suggestions.length > 0 && (
              <ul
                id="landmark-suggestions"
                className={cx(styles['suggestions'])}
                aria-label="Repères proposés"
              >
                {suggestions.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      className={cx(styles['suggestion'])}
                      // The field keeps the focus: touching a suggestion is not leaving it (SPEC-044-02 R3).
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pickLandmark(l)}
                    >
                      {l.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {/* SPEC-044-02 UI: a live region stays in the page, so what appears in it is read out. */}
            <div className={cx(styles['live'])} aria-live="polite">
              {noneFound !== null && (
                <Text size="small" tone="secondary">
                  {noLandmarkFoundText(noneFound)}
                </Text>
              )}
            </div>
            {values.landmarkId && (
              <Text size="small" tone="secondary">
                <span className={cx(styles['withIcon'])}>
                  <Icon name="circle-check" size={16} />
                  Repère choisi : {values.landmarkName}
                </span>
              </Text>
            )}
          </div>
          {values.landmarkId && (
            <Select
              label="Votre maison par rapport au repère"
              value={values.landmarkRelation}
              onChange={(e) =>
                update('place', { landmarkRelation: e.target.value as LandmarkRelation })
              }
            >
              {RELATIONS.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </Select>
          )}
          <div className={cx(styles['position'])}>
            <Button
              type="button"
              variant="secondary"
              loading={locating}
              leftIcon={<Icon name="map-pin" />}
              onClick={useMyPosition}
            >
              Utiliser ma position
            </Button>
            <div className={cx(styles['live'])} aria-live="polite">
              {positionLine && (
                <Text size="small" tone="secondary">
                  {positionLine}
                </Text>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className={cx(styles['group'])}>
          <legend className={cx(styles['legend'])}>Pour le livreur</legend>
          <Input
            label="Téléphone du destinataire"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="66 12 34 56"
            data-field="recipientPhone"
            // SPEC-044-02 R7: the recipient is in Chad — « +235 » is always in front.
            leadingText={DIAL_CODE}
            value={values.recipientPhone}
            onChange={(e) => update('recipientPhone', { recipientPhone: typedPhone(e) })}
            onBlur={() => left('recipientPhone')}
            {...errorProp('recipientPhone')}
          />
          <Input
            label="Indication pour le portail (facultatif)"
            placeholder="ex. portail bleu"
            data-field="doorHint"
            value={values.doorHint}
            maxLength={80}
            onChange={text('doorHint')}
            {...errorProp('doorHint')}
          />
          <Input
            label="Autre précision (facultatif)"
            helpText="Ce que vous diriez au livreur au téléphone."
            data-field="landmark"
            value={values.landmark}
            maxLength={500}
            onChange={text('landmark')}
            {...errorProp('landmark')}
          />
          <VoiceNoteRecorder
            hasSaved={hasSavedNote}
            pending={pendingNote}
            onRecorded={setPendingNote}
            onRemove={() => void removeSavedNote()}
            onPlaySaved={() => void playSavedNote()}
          />
          <Textarea
            label="Instructions de livraison (facultatif)"
            data-field="instructions"
            value={values.instructions}
            maxLength={500}
            rows={3}
            onChange={text('instructions')}
            {...errorProp('instructions')}
          />
        </fieldset>

        <div className={cx(styles['actions'])}>
          <Button type="submit" loading={saving}>
            {editing ? 'Enregistrer' : 'Ajouter'}
          </Button>
          <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
            Annuler
          </Button>
        </div>
      </Stack>
    </form>
  );
}
