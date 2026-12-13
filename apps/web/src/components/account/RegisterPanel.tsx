'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { PageLink as Link } from '@djafat/ui';
import { ndjamenaDate } from '@djafat/core';
import { WHATSAPP_TEXT, afterSignup, whatsappForeignIntro, type SignedIn } from '@djafat/sdk';
import { StepIn, SuccessCheck, Text } from '@djafat/ui';
import {
  Alert,
  Button,
  Checkbox,
  ErrorSummary,
  FieldSuggestion,
  Icon,
  Input,
  Radio,
} from '@/components/ui-client';
import { api } from '@/lib/api';
import {
  DIAL_CODE,
  SIGNUP_STEP_FIELDS,
  SUMMARY_MIN_FIELDS,
  VEHICLE_CHOICES,
  OTHER_NEIGHBOURHOOD,
  accountErrorMessage,
  backToAccountTypes,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  chooseAccountType,
  emailSuggestionFor,
  emailSuggestionText,
  emailTypoCheck,
  groupPhoneInput,
  maskEmail,
  messageOf,
  passwordChecklist,
  phoneFieldShowsDialCode,
  problemsTitle,
  registrationRequest,
  signupFieldErrors,
  startSignup,
  validateCourierFields,
  validateRegisterForm,
  validateRestaurantFields,
  withServerErrors,
  type AccountType,
  type CourierFieldValues,
  type FieldChecks,
  type RegisterFormValues,
  type RestaurantFieldValues,
  type SignupFlow,
} from '@/lib/account';
import { AccountTypeChoice } from './AccountTypeChoice';
import { focusField, focusFirstInvalid } from './focus';
import { CodeStep } from './CodeStep';
import { NeighbourhoodField, type NeighbourhoodOption } from './NeighbourhoodField';
import { PasswordField } from './PasswordField';
import { SignupDone } from './SignupDone';
import { WhatsappStep } from './WhatsappStep';
import styles from './account.module.css';

interface RegisterPanelProps {
  /** A customer: the session is kept and the visitor goes on (FEAT-020, unchanged). */
  readonly onSignedIn: (result: SignedIn) => void;
  /** A courier or a restaurant: the session is kept, the « what next » screen stays (SPEC-022-02 R6). */
  readonly onSignedUp: (result: SignedIn) => void;
  /** « Se connecter » under a number that already has an account. */
  readonly onGoToLogin: () => void;
  /** `?inscription=livreur | restaurant | client` (SPEC-022-01 R4). */
  readonly initialType?: string | null;
  /** FEAT-023 (SPEC-023-05 R4): the number that wrote on WhatsApp, already filled in. */
  readonly initialPhone?: string | null;
  /** `GET /auth/methods`: WhatsApp in service decides the step after the code (SPEC-023-06 R3). */
  readonly methods?: ReadonlyArray<{ id: string; available: boolean }> | null;
}

type Field =
  | keyof RegisterFormValues
  | 'vehicle'
  | 'neighbourhood'
  | 'neighbourhoodOther'
  | 'birthDate'
  | 'acceptTerms'
  | 'restaurantName';

/** FEAT-029 (SPEC-029-04 R2): a courier or a restaurant fills « Vous », then their activity. */
type Part = 'account' | 'details';

interface SignupValues {
  readonly type: AccountType | null;
  readonly account: RegisterFormValues;
  readonly courier: CourierFieldValues;
  readonly restaurant: RestaurantFieldValues;
}

const EMPTY: RegisterFormValues = { fullName: '', phone: '', email: '', password: '', confirm: '' };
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

const TITLES: Record<AccountType, string> = {
  customer: 'Client',
  courier: 'Livreur',
  restaurant: 'Restaurant',
};

/** SPEC-029-04 R8: how long « Compte créé » stays before a customer goes on. */
const CREATED_PAUSE_MS = 700;

const ACCOUNT_FIELDS = new Set<Field>(SIGNUP_STEP_FIELDS.account);

/** SPEC-029-03 R9: grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/**
 * « Créer un compte » (FEAT-020-VIS02; FEAT-022, SPEC-022-01 to 03): first
 * « Quel compte voulez-vous créer ? », then the type's form — the customer's
 * of FEAT-020 unchanged, the courier's with vehicle, neighbourhood, birth date
 * and terms, the restaurant's with its name and neighbourhood — checked
 * before sending (FEAT-024 rules included), then the e-mail code.
 *
 * FEAT-029: a courier or a restaurant fills two numbered steps (SPEC-029-04);
 * messages show when a field is left and go as soon as it is fixed, sending
 * lists the problems at the top (SPEC-029-02); the number is grouped, the
 * password's rules tick as they are met (SPEC-029-03); steps slide in.
 */
export function RegisterPanel({
  onSignedIn,
  onSignedUp,
  onGoToLogin,
  initialType,
  initialPhone,
  methods,
}: RegisterPanelProps) {
  const [flow, setFlow] = useState<SignupFlow<RegisterFormValues>>(() =>
    startSignup(initialType, { ...EMPTY, phone: initialPhone ?? '' }),
  );
  const [part, setPart] = useState<Part>('account');
  /** FEAT-023 (SPEC-023-06 R3): the session of a foreign number, waiting for its WhatsApp step. */
  const [confirming, setConfirming] = useState<SignedIn | null>(null);
  const [courier, setCourier] = useState<CourierFieldValues>(EMPTY_COURIER);
  const [restaurant, setRestaurant] = useState<RestaurantFieldValues>(EMPTY_RESTAURANT);
  const [neighbourhoods, setNeighbourhoods] = useState<NeighbourhoodOption[] | null>(null);
  const [checks, setChecks] = useState<FieldChecks<Field>>({});
  /** SPEC-029-02 R5: the box at the top, after a refused sending of this screen. */
  const [summaryOn, setSummaryOn] = useState(false);
  const [general, setGeneral] = useState<string | null>(null);
  /** The last API error's code: the « Se connecter » link under the number depends on it. */
  const [errorCode, setErrorCode] = useState<string | null>(null);
  /** Review 2 (WCAG 2.4.3): back from the code step, the form's first field takes the focus. */
  const [returned, setReturned] = useState(false);
  /** SPEC-022-01 « UI »: the focus follows the step (form title, then the choice again). */
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [registration, setRegistration] = useState<{ id: string; email: string } | null>(null);
  const [done, setDone] = useState<{ type: 'courier' | 'restaurant'; name: string } | null>(null);
  /** SPEC-029-04 R8: a customer's account just created — « Compte créé », then on. */
  const [created, setCreated] = useState<SignedIn | null>(null);
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const formTitle = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);

  const values = flow.account;
  const type = flow.step === 'choice' ? null : flow.step;
  const stepped = type === 'courier' || type === 'restaurant';
  const all: SignupValues = { type, account: values, courier, restaurant };

  // The neighbourhood list (SPEC-022-09 R5, public): once, when a courier or restaurant form opens.
  useEffect(() => {
    if (type !== 'courier' && type !== 'restaurant') return;
    if (neighbourhoods !== null) return;
    let cancelled = false;
    api.auth
      .neighbourhoods()
      .then((res) => !cancelled && setNeighbourhoods(res.neighbourhoods))
      .catch(() => !cancelled && setNeighbourhoods([]));
    return () => {
      cancelled = true;
    };
  }, [type, neighbourhoods]);

  useEffect(() => {
    if (moved && type) formTitle.current?.focus();
  }, [moved, type, part]);

  useEffect(() => {
    if (!created) return;
    const timer = setTimeout(() => onSignedIn(created), CREATED_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [created, onSignedIn]);

  /** Each field's rule — the words stay those of `@djafat/sdk` (SPEC-029-02 R6). */
  const rule = (field: Field, v: SignupValues): string | null => {
    if (ACCOUNT_FIELDS.has(field)) {
      return validateRegisterForm(v.account)[field as keyof RegisterFormValues] ?? null;
    }
    if (v.type === 'courier') {
      const errors = validateCourierFields(v.courier, ndjamenaDate(new Date()));
      return errors[field as keyof typeof errors] ?? null;
    }
    if (v.type === 'restaurant') {
      const errors = validateRestaurantFields(v.restaurant);
      return errors[field as keyof typeof errors] ?? null;
    }
    return null;
  };

  /** The fields on screen, in screen order (SPEC-029-02 R4, R5). */
  function screenFields(): readonly Field[] {
    if (!stepped || part === 'account') return SIGNUP_STEP_FIELDS.account;
    const detail: readonly Field[] =
      type === 'courier' ? SIGNUP_STEP_FIELDS.courier : SIGNUP_STEP_FIELDS.restaurant;
    const neighbourhood = type === 'courier' ? courier.neighbourhood : restaurant.neighbourhood;
    return detail.filter(
      (f) => f !== 'neighbourhoodOther' || neighbourhood === OTHER_NEIGHBOURHOOD,
    );
  }

  const changed = (field: Field, next: Partial<SignupValues>) =>
    setChecks((c) => checkOnChange(c, field, { ...all, ...next }, rule));
  const left = (field: Field) => setChecks((c) => checkOnBlur(c, field, all, rule));
  const message = (field: Field) => messageOf(checks, field);
  const errorProp = (field: Field) => (message(field) ? { error: message(field) } : {});

  const set = (field: keyof RegisterFormValues) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = field === 'phone' ? typedPhone(e) : e.target.value;
    const account: RegisterFormValues = {
      ...flow.account,
      ...({ [field]: value } as Partial<RegisterFormValues>),
    };
    setFlow((f) => ({ ...f, account: { ...f.account, [field]: value } }));
    changed(field, { account });
    if (field === 'phone') setErrorCode(null);
    if (field === 'email') setEmailHint(null);
  };

  const updateCourier = (field: Field, patch: Partial<CourierFieldValues>) => {
    const next = { ...courier, ...patch };
    setCourier(next);
    changed(field, { courier: next });
  };
  const updateRestaurant = (field: Field, patch: Partial<RestaurantFieldValues>) => {
    const next = { ...restaurant, ...patch };
    setRestaurant(next);
    changed(field, { restaurant: next });
  };

  function choose(next: AccountType) {
    setFlow((f) => chooseAccountType(f, next));
    setPart('account');
    setChecks({});
    setSummaryOn(false);
    setGeneral(null);
    setMoved(true);
  }

  /** « Changer de type » from the first form; « Retour » from step 3 (SPEC-029-04 R4). */
  function back() {
    // The account's messages stay; the activity's go with its screen.
    setChecks(
      (c) =>
        Object.fromEntries(
          SIGNUP_STEP_FIELDS.account.filter((f) => c[f]).map((f) => [f, c[f]]),
        ) as FieldChecks<Field>,
    );
    setSummaryOn(false);
    setGeneral(null);
    setMoved(true);
    if (stepped && part === 'details') {
      setPart('account');
      return;
    }
    setFlow((f) => backToAccountTypes(f));
  }

  /** SPEC-029-02 R4, R5: every field of the screen; true when all are right. */
  function screenIsRight(): boolean {
    const result = checkOnSubmit(checks, screenFields(), all, rule);
    setChecks(result.checks);
    if (result.problems.length === 0) {
      setSummaryOn(false);
      return true;
    }
    setSummaryOn(true);
    // SPEC-024-04 R2: a malformed address may still be a known provider mistyped.
    if (result.problems.includes('email')) setEmailHint(emailSuggestionFor(values.email));
    focusFirstInvalid(form.current);
    return false;
  }

  /** SPEC-024-04 R3, R4: a mistyped address stops the sending once. */
  function stopForTypo(): boolean {
    const typo = emailTypoCheck(values.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    return typo.suggestion !== null;
  }

  async function submit() {
    if (!type) return;
    setGeneral(null);
    if (!screenIsRight()) return;
    if (stepped && part === 'account') {
      // SPEC-029-04 R3: « Continuer » checks « Vous » only; the address is checked once more here.
      if (stopForTypo()) return;
      setPart('details');
      setMoved(true);
      return;
    }
    if (!stepped && stopForTypo()) return;
    setBusy(true);
    try {
      // SPEC-022-01-SC03: a customer's request is FEAT-020's, no type added.
      const { registrationId } = await api.auth.register(
        registrationRequest(type, values, courier, restaurant),
      );
      setRegistration({ id: registrationId, email: values.email.trim().toLowerCase() });
    } catch (err) {
      const mapped = signupFieldErrors(err, "L'inscription n'a pas pu être envoyée.");
      setChecks((c) => withServerErrors(c, mapped.fields));
      setGeneral(mapped.general);
      setErrorCode(mapped.code);
      // SPEC-029-04 R5: a refusal on « Vous » brings that step back.
      const onAccount = (Object.keys(mapped.fields) as Field[]).some((f) => ACCOUNT_FIELDS.has(f));
      if (stepped && onAccount) setPart('account');
      focusFirstInvalid(form.current);
    } finally {
      setBusy(false);
    }
  }

  /**
   * SPEC-023-06 R4: the end of today's sign-up, decided by `afterSignup` once the
   * WhatsApp step is done or skipped — the customer leaves, the others see
   * « et maintenant ? ».
   */
  function finishSignup(result: SignedIn) {
    const next = afterSignup({
      type: type ?? 'customer',
      phone: result.user.phone,
      methods,
      whatsappStepDone: true,
    });
    if (next === 'what_next' && (type === 'courier' || type === 'restaurant')) {
      onSignedUp(result);
      setDone({ type, name: restaurant.restaurantName.trim() });
    } else {
      // SPEC-029-04 R8: « Compte créé » for a moment, then the page asked for.
      setCreated(result);
    }
  }

  if (done) {
    return (
      <StepIn key="done">
        <SignupDone type={done.type} restaurantName={done.name} />
      </StepIn>
    );
  }

  if (created) {
    return (
      <StepIn key="created">
        <div className={styles['panel']}>
          <SuccessCheck text="Compte créé" />
          <Text tone="secondary">Bienvenue sur DJAFAT !</Text>
        </div>
      </StepIn>
    );
  }

  // FEAT-023 (SPEC-023-06 R3, FEAT-023-VIS03): a foreign number confirms itself by WhatsApp, or later.
  if (confirming) {
    return (
      <StepIn key="confirming">
        <WhatsappStep
          purpose="confirm"
          before={
            <p className={styles['stepDone']}>
              <Icon name="circle-check" size={16} /> {WHATSAPP_TEXT.accountCreated}
            </p>
          }
          intro={<Text tone="secondary">{whatsappForeignIntro(confirming.user.phone)}</Text>}
          start={() => api.auth.startPhoneWhatsapp()}
          accountPhone={confirming.user.phone}
          confirmedContinue
          onConfirmed={() => finishSignup(confirming)}
          backLabel={WHATSAPP_TEXT.later}
          backVariant="secondary"
          onBack={() => finishSignup(confirming)}
        />
      </StepIn>
    );
  }

  if (registration) {
    return (
      <StepIn key="code">
        <CodeStep
          title="Vérifiez votre e-mail"
          intro={`Entrez le code à 6 chiffres envoyé à ${maskEmail(registration.email)} (valable 5 min).`}
          busy={busy}
          error={general}
          submitLabel="Vérifier"
          onSubmit={(code) => {
            void (async () => {
              setGeneral(null);
              setBusy(true);
              try {
                const result = await api.auth.verifyRegistration(registration.id, code);
                const next = afterSignup({
                  type: type ?? 'customer',
                  phone: result.user.phone,
                  methods,
                });
                if (next === 'whatsapp_confirm') {
                  onSignedUp(result); // the session first: the confirmation is a signed-in route (R6)
                  setConfirming(result);
                } else {
                  finishSignup(result);
                }
              } catch (err) {
                setGeneral(accountErrorMessage(err, 'Code invalide ou expiré.'));
              } finally {
                setBusy(false);
              }
            })();
          }}
          onResend={async () => {
            try {
              await api.auth.resendRegistration(registration.id);
            } catch (err) {
              setGeneral(accountErrorMessage(err, "Impossible d'envoyer le code."));
            }
          }}
          backLabel="Modifier l’adresse e-mail"
          onBack={() => {
            setReturned(true);
            setRegistration(null);
            setGeneral(null);
          }}
        />
      </StepIn>
    );
  }

  if (!type) {
    return (
      <StepIn key="choice">
        <AccountTypeChoice onChoose={choose} focusTitle={moved} />
      </StepIn>
    );
  }

  const phoneTaken = errorCode === 'PHONE_ALREADY_USED' && Boolean(message('phone'));
  const neighbourhoodProps = (
    current: { neighbourhood: string; neighbourhoodOther: string },
    update: (
      field: Field,
      patch: Partial<{ neighbourhood: string; neighbourhoodOther: string }>,
    ) => void,
    label: string,
  ) => ({
    label,
    options: neighbourhoods,
    value: current.neighbourhood,
    other: current.neighbourhoodOther,
    error: message('neighbourhood'),
    otherError: message('neighbourhoodOther'),
    onChange: (value: string) => update('neighbourhood', { neighbourhood: value }),
    onOtherChange: (value: string) => update('neighbourhoodOther', { neighbourhoodOther: value }),
    onBlur: () => left('neighbourhood'),
    onOtherBlur: () => left('neighbourhoodOther'),
  });

  const fieldError = (field: Field) =>
    message(field) ? (
      <p role="alert" className={styles['fieldError']}>
        <Icon name="circle-alert" size={16} />
        <span>{message(field)}</span>
      </p>
    ) : null;

  const accountFields = (
    <>
      <Input
        autoFocus={returned}
        label="Nom complet"
        autoComplete="name"
        autoCapitalize="words"
        placeholder="Prénom Nom"
        value={values.fullName}
        onChange={set('fullName')}
        onBlur={() => left('fullName')}
        data-field="fullName"
        {...errorProp('fullName')}
        required
      />
      <Input
        label="Numéro de téléphone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="66 12 34 56"
        {...(phoneFieldShowsDialCode(values.phone) ? { leadingText: DIAL_CODE } : {})}
        value={values.phone}
        onChange={set('phone')}
        onBlur={() => left('phone')}
        data-field="phone"
        {...errorProp('phone')}
        required
      />
      {phoneTaken && (
        <button type="button" className={styles['linkButton']} onClick={onGoToLogin}>
          Se connecter
        </button>
      )}
      <Input
        label={type === 'customer' ? 'E-mail' : 'E-mail (votre identifiant)'}
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="vous@gmail.com"
        value={values.email}
        onChange={set('email')}
        onBlur={() => left('email')}
        data-field="email"
        {...errorProp('email')}
        required
      />
      <FieldSuggestion
        text={emailHint ? emailSuggestionText(emailHint) : null}
        actionLabel="Oui, corriger"
        onAction={() => {
          if (emailHint) {
            const account = { ...flow.account, email: emailHint };
            setFlow((f) => ({ ...f, account: { ...f.account, email: emailHint } }));
            changed('email', { account });
          }
          setEmailHint(null);
          focusField(form.current, 'input[type="email"]');
        }}
      />
      <PasswordField
        label="Mot de passe (8 caractères minimum)"
        autoComplete="new-password"
        value={values.password}
        onChange={set('password')}
        onBlur={() => left('password')}
        data-field="password"
        error={message('password')}
        checklist={passwordChecklist(values.password, {
          email: values.email.trim().toLowerCase(),
          phone: values.phone,
          fullName: values.fullName,
        }).map((r) => ({ id: r.id, label: r.label, met: r.state === 'met' }))}
        required
      />
      <PasswordField
        label="Confirmer le mot de passe"
        autoComplete="new-password"
        value={values.confirm}
        onChange={set('confirm')}
        onBlur={() => left('confirm')}
        data-field="confirm"
        error={message('confirm')}
        required
      />
    </>
  );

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

  const fields = screenFields();
  const problems = fields.filter((f) => message(f));
  const showSummary = summaryOn && fields.length >= SUMMARY_MIN_FIELDS && problems.length > 0;
  const stepNumber = !stepped ? null : part === 'account' ? 2 : 3;
  const title = !stepped
    ? TITLES[type]
    : part === 'account'
      ? 'Vous'
      : type === 'courier'
        ? 'Votre activité'
        : 'Votre restaurant';

  return (
    <StepIn key={`${type}-${part}`}>
      <form
        ref={form}
        className={styles['panel']}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className={styles['stepHeader']}>
          <div className={styles['stepRow']}>
            <button
              type="button"
              className={`${styles['linkButton']} ${styles['backLink']}`}
              onClick={back}
            >
              <Icon name="arrow-left" size={16} />
              {stepped && part === 'details' ? 'Retour' : 'Changer de type'}
            </button>
            {stepNumber && (
              <p className={styles['stepCount']}>
                Étape {stepNumber} sur 3 · {TITLES[type]}
              </p>
            )}
          </div>
          {stepNumber && (
            <div
              className={`${styles['progress']} ${styles[`progress${stepNumber}`]}`}
              role="progressbar"
              aria-label={`Étape ${stepNumber} sur 3`}
              aria-valuemin={1}
              aria-valuemax={3}
              aria-valuenow={stepNumber}
            >
              <span />
            </div>
          )}
          <h2 ref={formTitle} tabIndex={-1} className={styles['stepTitle']}>
            {title}
          </h2>
        </div>
        {general && <Alert tone="danger">{general}</Alert>}
        {showSummary && (
          <ErrorSummary
            title={problemsTitle(problems.length)}
            items={problems.map((f) => ({
              key: f,
              message: message(f) ?? '',
              onSelect: () => focusField(form.current, `[data-field="${f}"]`),
            }))}
          />
        )}

        {(!stepped || part === 'account') && accountFields}

        {type === 'courier' && part === 'details' && (
          <>
            <fieldset className={styles['choiceGroup']}>
              <legend>Véhicule</legend>
              {VEHICLE_CHOICES.map((choice, i) => (
                <Radio
                  key={choice.id}
                  name="vehicle"
                  label={choice.label}
                  checked={courier.vehicle === choice.id}
                  {...(i === 0 ? { 'data-field': 'vehicle' } : {})}
                  {...(message('vehicle') ? { 'aria-invalid': true } : {})}
                  onChange={() => updateCourier('vehicle', { vehicle: choice.id })}
                />
              ))}
            </fieldset>
            {fieldError('vehicle')}
            <NeighbourhoodField
              {...neighbourhoodProps(
                courier,
                (field, patch) => updateCourier(field, patch),
                'Quartier où vous travaillez',
              )}
            />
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
          </>
        )}

        {type === 'restaurant' && part === 'details' && (
          <>
            <Input
              label="Nom du restaurant"
              placeholder="Chez Fatimé"
              value={restaurant.restaurantName}
              maxLength={80}
              onChange={(e) =>
                updateRestaurant('restaurantName', { restaurantName: e.target.value })
              }
              onBlur={() => left('restaurantName')}
              data-field="restaurantName"
              {...errorProp('restaurantName')}
              required
            />
            <NeighbourhoodField
              {...neighbourhoodProps(
                restaurant,
                (field, patch) => updateRestaurant(field, patch),
                "Quartier (N'Djamena)",
              )}
            />
            {terms(restaurant.acceptTerms, (acceptTerms) =>
              updateRestaurant('acceptTerms', { acceptTerms }),
            )}
          </>
        )}

        <Button type="submit" loading={busy} fullWidth>
          {stepped && part === 'account' ? 'Continuer' : 'Créer mon compte'}
        </Button>
        {(!stepped || part === 'details') && (
          <p className={styles['hint']}>
            Un code de confirmation sera envoyé à votre adresse e-mail.
          </p>
        )}
      </form>
    </StepIn>
  );
}
