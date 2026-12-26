'use client';

import { useEffect, useRef, useState } from 'react';
import { PageLink as Link } from '@djafat/ui';
import { ndjamenaDate } from '@djafat/core';
import type { MeProfile } from '@djafat/sdk';
import { Stack, Text, cx } from '@djafat/ui';
import { Alert, Button, Checkbox, ErrorSummary, Icon, Input, Radio } from '@/components/ui-client';
import { api, appUrl } from '@/lib/api';
import {
  OTHER_NEIGHBOURHOOD,
  SIGNUP_STEP_FIELDS,
  SUMMARY_MIN_FIELDS,
  VEHICLE_CHOICES,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  courierSignupFields,
  messageOf,
  problemsTitle,
  restaurantSignupFields,
  signupDoneText,
  signupDoneTitle,
  signupFieldErrors,
  validateCourierFields,
  validateRestaurantFields,
  withServerErrors,
  type CourierFieldValues,
  type FieldChecks,
  type RestaurantFieldValues,
} from '@/lib/account';
import { NeighbourhoodField, type NeighbourhoodOption } from './NeighbourhoodField';
import { focusField, focusFirstInvalid } from './focus';
import styles from './account.module.css';

type Kind = 'courier' | 'restaurant';
type Field =
  | 'vehicle'
  | 'neighbourhood'
  | 'neighbourhoodOther'
  | 'birthDate'
  | 'acceptTerms'
  | 'restaurantName';

const EMPTY_COURIER: CourierFieldValues = {
  vehicle: null,
  neighbourhood: '',
  neighbourhoodOther: '',
  birthDate: '',
  acceptTerms: false,
};
const EMPTY_RESTAURANT: RestaurantFieldValues = {
  restaurantName: '',
  neighbourhood: '',
  neighbourhoodOther: '',
  acceptTerms: false,
};

interface WorkValues {
  readonly kind: Kind;
  readonly courier: CourierFieldValues;
  readonly restaurant: RestaurantFieldValues;
}

/** Each field's rule, with the sign-up's words (FEAT-044, SPEC-044-05 R7). */
function rule(field: Field, v: WorkValues): string | null {
  const errors: Partial<Record<Field, string>> =
    v.kind === 'courier'
      ? validateCourierFields(v.courier, ndjamenaDate(new Date()))
      : validateRestaurantFields(v.restaurant);
  return errors[field] ?? null;
}

/** The form's fields in screen order, as at sign-up (`SIGNUP_STEP_FIELDS`). */
function fieldsOf(v: WorkValues): readonly Field[] {
  const neighbourhood = v.kind === 'courier' ? v.courier.neighbourhood : v.restaurant.neighbourhood;
  return SIGNUP_STEP_FIELDS[v.kind].filter(
    (f) => f !== 'neighbourhoodOther' || neighbourhood === OTHER_NEIGHBOURHOOD,
  );
}

/**
 * In « Mon profil » (FEAT-022, SPEC-022-08): « Devenir livreur » or « Inscrire
 * mon restaurant » adds the role to THIS account — same e-mail, same phone —
 * with the type's fields. A role already held shows the way to its app instead
 * (R3); a restaurant owner has one restaurant (R5).
 *
 * FEAT-045 (SPEC-045-01 R3): only for the account that came to sign up, from the
 * courier app's or the restaurant console's link (`/profil?devenir=livreur`):
 * `kind`'s form, open on arrival — never the other kind, never « Travailler avec
 * DJAFAT » on the profile of a customer.
 */
export function WorkSection({
  me,
  kind,
  onUpdated,
  cardClassName,
  labelClassName,
  mutedClassName,
}: {
  readonly me: MeProfile;
  readonly kind: Kind;
  readonly onUpdated: (profile: MeProfile) => void;
  readonly cardClassName: string;
  readonly labelClassName: string;
  readonly mutedClassName: string;
}) {
  const [open, setOpen] = useState<Kind | null>(kind);
  const [courier, setCourier] = useState<CourierFieldValues>(EMPTY_COURIER);
  const [restaurant, setRestaurant] = useState<RestaurantFieldValues>(EMPTY_RESTAURANT);
  const [neighbourhoods, setNeighbourhoods] = useState<NeighbourhoodOption[] | null>(null);
  // FEAT-044 (SPEC-044-05 R7): the sign-in's rule — nothing while typing, the message when left.
  const [checks, setChecks] = useState<FieldChecks<Field>>({});
  const [summaryOn, setSummaryOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ kind: Kind; name: string } | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const isCourier = me.roles.includes('courier');
  const isOwner = me.roles.includes('restaurant_owner');
  // SPEC-022-08 R5 (v4): one account, one restaurant — staff register theirs with another account.
  const isStaff = me.roles.includes('restaurant_staff');
  // Review FEAT-045 2.2: the e-mail is asked for where the form is offered only — a role already
  // held shows the way to its app instead (SPEC-022-08 R3, R5).
  const offered = kind === 'courier' ? !isCourier : !isOwner && !isStaff;

  useEffect(() => {
    if (!open || neighbourhoods !== null) return;
    let cancelled = false;
    api.auth
      .neighbourhoods()
      .then((res) => !cancelled && setNeighbourhoods(res.neighbourhoods))
      .catch(() => !cancelled && setNeighbourhoods([]));
    return () => {
      cancelled = true;
    };
  }, [open, neighbourhoods]);

  useEffect(() => {
    if (open) title.current?.focus();
  }, [open]);

  const values: WorkValues = { kind: open ?? 'courier', courier, restaurant };
  const message = (field: Field) => messageOf(checks, field);
  const errorProp = (field: Field) => (message(field) ? { error: message(field) } : {});
  const left = (field: Field) => setChecks((c) => checkOnBlur(c, field, values, rule));

  function openForm(kind: Kind | null) {
    setOpen(kind);
    setChecks({});
    setSummaryOn(false);
    setError(null);
  }

  const updateCourier = (field: Field, patch: Partial<CourierFieldValues>) => {
    const next = { ...courier, ...patch };
    setCourier(next);
    setChecks((c) => checkOnChange(c, field, { kind: 'courier', courier: next, restaurant }, rule));
  };
  const updateRestaurant = (field: Field, patch: Partial<RestaurantFieldValues>) => {
    const next = { ...restaurant, ...patch };
    setRestaurant(next);
    setChecks((c) =>
      checkOnChange(c, field, { kind: 'restaurant', courier, restaurant: next }, rule),
    );
  };

  async function submit(kind: Kind) {
    setError(null);
    const current: WorkValues = { kind, courier, restaurant };
    const result = checkOnSubmit(checks, fieldsOf(current), current, rule);
    setChecks(result.checks);
    if (result.problems.length > 0) {
      setSummaryOn(true);
      focusFirstInvalid(formRef.current);
      return;
    }
    setSummaryOn(false);
    setBusy(true);
    try {
      const profile =
        kind === 'courier'
          ? await api.auth.becomeCourier(courierSignupFields(courier))
          : await api.auth.registerRestaurant(restaurantSignupFields(restaurant));
      onUpdated(profile);
      setDone({ kind, name: restaurant.restaurantName.trim() });
      openForm(null);
    } catch (err) {
      const mapped = signupFieldErrors(err, "L'envoi n'a pas abouti. Réessayez.");
      setChecks((c) => withServerErrors(c, mapped.fields));
      setError(mapped.general);
      focusFirstInvalid(formRef.current);
    } finally {
      setBusy(false);
    }
  }

  // SPEC-029-02 R6: an icon and the text, never the colour alone.
  const fieldError = (field: Field) =>
    message(field) ? (
      <p role="alert" className={styles['fieldError']}>
        <Icon name="circle-alert" size={16} />
        <span>{message(field)}</span>
      </p>
    ) : null;

  // Q26: a box is checked when it changes, not when it is left.
  const terms = (checked: boolean, onChange: (value: boolean) => void) => (
    <>
      <Checkbox
        label="J'accepte les conditions d'utilisation"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        data-field="acceptTerms"
        {...(message('acceptTerms') ? { 'aria-invalid': true } : {})}
      />
      <Link className={styles['linkButton']} href="/conditions" target="_blank">
        Lire les conditions d’utilisation
      </Link>
      {fieldError('acceptTerms')}
    </>
  );

  const neighbourhood = (
    current: { neighbourhood: string; neighbourhoodOther: string },
    update: (
      field: Field,
      patch: Partial<{ neighbourhood: string; neighbourhoodOther: string }>,
    ) => void,
    label: string,
  ) => (
    <NeighbourhoodField
      label={label}
      options={neighbourhoods}
      value={current.neighbourhood}
      other={current.neighbourhoodOther}
      error={message('neighbourhood')}
      otherError={message('neighbourhoodOther')}
      onChange={(value) => update('neighbourhood', { neighbourhood: value })}
      onOtherChange={(value) => update('neighbourhoodOther', { neighbourhoodOther: value })}
      onBlur={() => left('neighbourhood')}
      onOtherBlur={() => left('neighbourhoodOther')}
    />
  );

  // SPEC-044-05 R7 (SPEC-029-02 R5): the box « N points à corriger » on a form of more than 3 fields.
  const shown = open ? fieldsOf(values) : [];
  const problems = shown.filter((f) => message(f));
  const summary =
    summaryOn && shown.length >= SUMMARY_MIN_FIELDS && problems.length > 0 ? (
      <ErrorSummary
        title={problemsTitle(problems.length)}
        items={problems.map((f) => ({
          key: f,
          message: message(f) ?? '',
          onSelect: () => focusField(formRef.current, `[data-field="${f}"]`),
        }))}
      />
    ) : null;

  const courierLink = appUrl('courier');
  const consoleLink = appUrl('restaurant');

  return (
    <section className={cx(cardClassName)} aria-labelledby="work-title">
      <Stack gap="sm">
        <p id="work-title" className={cx(labelClassName)}>
          {kind === 'courier' ? 'Livreur' : 'Restaurant'}
        </p>
        {done && (
          // The success box draws its own check: the title goes without the SDK's emoji.
          <Alert tone="success">
            {signupDoneTitle(done.kind, done.name)} — {signupDoneText(done.kind, done.name).text}
          </Alert>
        )}
        {error && <Alert tone="danger">{error}</Alert>}
        {!me.emailVerified && offered && (
          <p className={cx(mutedClassName)}>
            {kind === 'courier' ? 'Pour devenir livreur' : 'Pour inscrire votre restaurant'},
            confirmez d’abord votre adresse e-mail (plus haut).
          </p>
        )}

        {kind !== 'courier' ? null : isCourier ? (
          courierLink ? (
            <a className={styles['linkButton']} href={courierLink}>
              Mon dossier de livreur
            </a>
          ) : (
            <Text>Vous êtes livreur : ouvrez l’application DJAFAT Livreur.</Text>
          )
        ) : open === 'courier' ? (
          <form
            ref={formRef}
            className={styles['panel']}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit('courier');
            }}
          >
            <h2 ref={title} tabIndex={-1} className={styles['stepTitle']}>
              Devenir livreur
            </h2>
            {summary}
            <fieldset className={styles['choiceGroup']}>
              <legend>Véhicule</legend>
              {VEHICLE_CHOICES.map((choice, i) => (
                <Radio
                  key={choice.id}
                  name="profile-vehicle"
                  label={choice.label}
                  checked={courier.vehicle === choice.id}
                  {...(i === 0 ? { 'data-field': 'vehicle' } : {})}
                  {...(message('vehicle') ? { 'aria-invalid': true } : {})}
                  onChange={() => updateCourier('vehicle', { vehicle: choice.id })}
                />
              ))}
            </fieldset>
            {fieldError('vehicle')}
            {neighbourhood(
              courier,
              (field, patch) => updateCourier(field, patch),
              'Quartier où vous travaillez',
            )}
            <Input
              label="Date de naissance"
              type="date"
              helpText="Il faut avoir au moins 18 ans."
              value={courier.birthDate}
              onChange={(e) => updateCourier('birthDate', { birthDate: e.target.value })}
              onBlur={() => left('birthDate')}
              data-field="birthDate"
              {...errorProp('birthDate')}
              required
            />
            {terms(courier.acceptTerms, (acceptTerms) =>
              updateCourier('acceptTerms', { acceptTerms }),
            )}
            <Button type="submit" loading={busy} fullWidth>
              Devenir livreur
            </Button>
            <Button type="button" variant="ghost" fullWidth onClick={() => openForm(null)}>
              Annuler
            </Button>
          </form>
        ) : (
          open === null && (
            <Button type="button" variant="secondary" onClick={() => openForm('courier')}>
              Devenir livreur
            </Button>
          )
        )}

        {kind !== 'restaurant' ? null : isOwner ? (
          consoleLink ? (
            <a className={styles['linkButton']} href={consoleLink}>
              Mon restaurant
            </a>
          ) : (
            <Text>Vous avez un restaurant : ouvrez la console restaurant.</Text>
          )
        ) : isStaff ? (
          <Text>
            Ce compte fait partie de l&apos;équipe d&apos;un restaurant : inscrivez le vôtre avec un
            autre compte.
          </Text>
        ) : open === 'restaurant' ? (
          <form
            ref={formRef}
            className={styles['panel']}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void submit('restaurant');
            }}
          >
            <h2 ref={title} tabIndex={-1} className={styles['stepTitle']}>
              Inscrire mon restaurant
            </h2>
            {summary}
            <Input
              label="Nom du restaurant"
              placeholder="Chez Fatimé"
              maxLength={80}
              value={restaurant.restaurantName}
              onChange={(e) =>
                updateRestaurant('restaurantName', { restaurantName: e.target.value })
              }
              onBlur={() => left('restaurantName')}
              data-field="restaurantName"
              {...errorProp('restaurantName')}
              required
            />
            {neighbourhood(
              restaurant,
              (field, patch) => updateRestaurant(field, patch),
              "Quartier (N'Djamena)",
            )}
            {terms(restaurant.acceptTerms, (acceptTerms) =>
              updateRestaurant('acceptTerms', { acceptTerms }),
            )}
            <Button type="submit" loading={busy} fullWidth>
              Inscrire mon restaurant
            </Button>
            <Button type="button" variant="ghost" fullWidth onClick={() => openForm(null)}>
              Annuler
            </Button>
          </form>
        ) : (
          open === null && (
            <Button type="button" variant="secondary" onClick={() => openForm('restaurant')}>
              Inscrire mon restaurant
            </Button>
          )
        )}
      </Stack>
    </section>
  );
}
