'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMAIL_STEP_LINE,
  EMAIL_STEP_TITLE,
  SESSION_EXPIRED_MESSAGE,
  accountErrorMessage,
  accountName,
  becomeBack,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  emailChangeErrors,
  emailCodeRefusal,
  emailStepFields,
  emailSuggestionText,
  emailTypoCheck,
  fieldErrorsFromApi,
  firstBecomeStep,
  loginEmailError,
  loginPasswordError,
  messageOf,
  personNameError,
  withServerErrors,
  type BecomeStep,
  type FieldChecks,
  type HeldSession,
  type RestaurantField,
  type RestaurantFieldValues,
  type TeamSessionKeeper,
} from '@djafat/sdk';
import { Heading, Stack, StepIn, Text, cx } from '@djafat/ui';
import { EmailCodeStep } from '@/components/EmailCodeStep';
import { RestaurantCreated } from '@/components/RestaurantCreated';
import { RestaurantDetailsFields, useNeighbourhoods } from '@/components/RestaurantDetailsFields';
import { Alert, Button, FieldSuggestion, Input, PasswordInput } from '@/components/ui-client';
import {
  BECOME_TEXTS,
  EMPTY_RESTAURANT,
  SIGNUP_TEXTS,
  becomeRestaurant,
  restaurantFields,
  restaurantRule,
} from '@/lib/signup';
import styles from './Signup.module.css';

type EmailField = 'fullName' | 'email' | 'currentPassword';
type EmailValues = Readonly<Record<EmailField, string>>;
type Step = BecomeStep | 'done' | 'revoked';

/**
 * FEAT-048 (SPEC-048-02): « Inscrire mon restaurant avec ce compte », in place of the refusal —
 * the account that signed in without a restaurant, its session held in memory (`held`). The address
 * and its code first when the account has none confirmed (the name too when it has none), then
 * « Votre restaurant »; then « Compte restaurant créé ». « Annuler », at every step, closes the
 * held session and brings the sign-in form back.
 */
export function BecomeRestaurant({
  held,
  keeper,
  onLeave,
}: {
  readonly held: HeldSession;
  /** The console's keeper: the session and the device token are stored through it, at the end only. */
  readonly keeper: TeamSessionKeeper;
  /** Back to the sign-in form, with a message or none (« Annuler »). */
  readonly onLeave: (message: string | null) => void;
}) {
  const account = held.signedIn.user;
  const asked = emailStepFields(account);
  const [step, setStep] = useState<Step>(() => firstBecomeStep(account));
  /** Whether the address step is part of this account's way (« Retour » goes back to it). */
  const [emailAsked, setEmailAsked] = useState(() => firstBecomeStep(account) === 'email');
  const [emailValues, setEmailValues] = useState<EmailValues>({
    fullName: '',
    email: asked.email,
    currentPassword: '',
  });
  const [emailChecks, setEmailChecks] = useState<FieldChecks<EmailField>>({});
  /** The name saved on the account (`PATCH /me`): not sent twice. */
  const [savedName, setSavedName] = useState<string | null>(null);
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantFieldValues>(EMPTY_RESTAURANT);
  const [checks, setChecks] = useState<FieldChecks<RestaurantField>>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** R3: one sending at a time, even for two clicks in a row. */
  const sending = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const stepTitle = useRef<HTMLDivElement>(null);
  /** Moves the focus once the screen has the refused field, or the address, on it. */
  const [focusNext, setFocusNext] = useState<{ readonly selector: string } | null>(null);
  const shownStep = useRef<Step | null>(null);
  const neighbourhoods = useNeighbourhoods(
    step === 'activity',
    useCallback(() => held.api.auth.neighbourhoods(), [held]),
  );

  // « UI »: the screen's title takes the focus when it opens in place of the form, then each
  // step's own title (WCAG 2.4.3); the code's boxes and « Compte restaurant créé » take it alone.
  useEffect(() => {
    const before = shownStep.current;
    shownStep.current = step;
    if (before === step) return;
    if (before === null || step === 'revoked') title.current?.focus();
    else stepTitle.current?.focus();
  }, [step]);
  useEffect(() => {
    if (focusNext) root.current?.querySelector<HTMLElement>(focusNext.selector)?.focus();
  }, [focusNext]);
  const focusRefused = () => setFocusNext({ selector: '[aria-invalid="true"]' });

  /** One sending at a time: `busy` shows it, `sending` refuses the second click at once. */
  async function send(action: () => Promise<void>, onError: (err: unknown) => void) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setGeneral(null);
    try {
      await action();
    } catch (err) {
      onError(err);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  /* ── the address and its code (R2) ── */

  const emailRule = (field: EmailField, v: EmailValues): string | null => {
    if (field === 'fullName') return asked.askName ? personNameError(v.fullName) : null;
    if (field === 'email') return loginEmailError(v.email);
    return asked.askCurrentPassword ? loginPasswordError(v.currentPassword) : null;
  };
  const emailFields: readonly EmailField[] = [
    ...(asked.askName ? (['fullName'] as const) : []),
    'email',
    ...(asked.askCurrentPassword ? (['currentPassword'] as const) : []),
  ];
  const setEmailField = (field: EmailField, value: string) => {
    const next = { ...emailValues, [field]: value };
    setEmailValues(next);
    setEmailChecks((c) => checkOnChange(c, field, next, emailRule));
    setGeneral(null);
    if (field === 'email') setEmailHint(null);
  };
  const emailProps = (field: EmailField) => ({
    value: emailValues[field],
    onChange: (e: { target: { value: string } }) => setEmailField(field, e.target.value),
    onBlur: () => setEmailChecks((c) => checkOnBlur(c, field, emailValues, emailRule)),
    error: messageOf(emailChecks, field),
    'data-field': field,
    required: true,
  });
  /** The address the code goes to, as the server keeps it. */
  const address = emailValues.email.trim().toLowerCase();

  async function sendEmailCode() {
    const name = emailValues.fullName.trim().replace(/\s+/g, ' ');
    if (asked.askName && savedName !== name) {
      await held.api.auth.updateName(name);
      setSavedName(name);
    }
    await held.api.auth.requestEmailVerification(
      address,
      asked.askCurrentPassword ? emailValues.currentPassword : undefined,
    );
  }

  /** « Recevoir le code » — the name first (`PATCH /me`), then the code (`POST /me/email`). */
  function askEmailCode() {
    const result = checkOnSubmit(emailChecks, emailFields, emailValues, emailRule);
    setEmailChecks(result.checks);
    if (result.problems.length > 0) {
      focusRefused();
      return;
    }
    const typo = emailTypoCheck(emailValues.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    if (typo.suggestion) return;
    void send(
      async () => {
        await sendEmailCode();
        setStep('email-code');
      },
      (err) => {
        // Under its field: a name the server refused, another account's address, a wrong password.
        const name = fieldErrorsFromApi(err, ['fullName'] as const, BECOME_TEXTS.sendFailed);
        const mapped = emailChangeErrors(err, BECOME_TEXTS.sendFailed);
        const own: Partial<Record<EmailField, string>> = name.fields.fullName
          ? { fullName: name.fields.fullName }
          : mapped.fields;
        setEmailChecks((c) => withServerErrors(c, own));
        setGeneral(name.fields.fullName ? null : mapped.general);
        focusRefused();
      },
    );
  }

  /** The right code confirms the address (`POST /me/email/verify`); then « Votre restaurant ». */
  async function confirmEmail(code: string) {
    try {
      await held.api.auth.confirmEmail(address, code);
      setStep('activity');
      return null;
    } catch (err) {
      const refusal = emailCodeRefusal(err);
      const { takenAddress } = refusal;
      if (!takenAddress) return refusal;
      // R2 (FEAT-046-Q35): another account's address — back to it, the words under it.
      setEmailChecks((c) => withServerErrors(c, { email: takenAddress }));
      setStep('email');
      setFocusNext({ selector: '[data-field="email"]' });
      return null;
    }
  }

  /* ── « Votre restaurant » and « Inscrire mon restaurant » (R3, R4) ── */

  function submitRestaurant() {
    if (sending.current) return;
    const result = checkOnSubmit(
      checks,
      restaurantFields(restaurant.neighbourhood),
      restaurant,
      restaurantRule,
    );
    setChecks(result.checks);
    if (result.problems.length > 0) {
      setGeneral(null);
      focusRefused();
      return;
    }
    void send(
      async () => {
        const outcome = await becomeRestaurant(
          {
            become: (input) => held.api.auth.registerRestaurant(input),
            me: () => held.api.auth.me(),
            renew: () => held.renew(),
          },
          restaurant,
        );
        switch (outcome.kind) {
          case 'granted':
            // R4: the held client is forgotten before the console's own client takes the session.
            held.forget();
            await keeper.saveSession({ ...held.signedIn, ...outcome.tokens, user: outcome.user });
            if (held.signedIn.deviceToken) await keeper.saveDeviceToken(held.signedIn.deviceToken);
            setStep('done');
            break;
          case 'relogin':
            held.forget();
            onLeave(BECOME_TEXTS.relogin);
            break;
          case 'expired':
            held.forget();
            onLeave(SESSION_EXPIRED_MESSAGE);
            break;
          case 'revoked':
            setGeneral(outcome.message);
            setStep('revoked');
            break;
          case 'email':
            setGeneral(outcome.message);
            setEmailAsked(true);
            setStep('email');
            break;
          case 'refused':
            setChecks((c) => withServerErrors(c, outcome.fields));
            setGeneral(outcome.general);
            focusRefused();
            break;
        }
      },
      // SC07: the network (or another trouble) at the top; nothing typed is lost.
      (err) => setGeneral(accountErrorMessage(err, BECOME_TEXTS.sendFailed)),
    );
  }

  /** R5: « Annuler » — the held session closed on the server, then the sign-in form. */
  function cancel() {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    void held.close().finally(() => onLeave(null));
  }

  function back() {
    if (sending.current || step === 'done' || step === 'revoked') return;
    const to = becomeBack(step, emailAsked);
    if (to === 'cancel') return;
    setGeneral(null);
    setStep(to);
  }

  if (step === 'done') {
    return <RestaurantCreated name={restaurant.restaurantName.trim().replace(/\s+/g, ' ')} />;
  }

  const stepHeading = (text: string) => (
    <div ref={stepTitle} tabIndex={-1} className={cx(styles['focusTarget'])}>
      <Heading level={3}>{text}</Heading>
    </div>
  );

  return (
    <div ref={root}>
      <Stack gap="lg">
        <Stack gap="xs">
          <div ref={title} tabIndex={-1} className={cx(styles['focusTarget'])}>
            <Heading level={2}>{BECOME_TEXTS.title}</Heading>
          </div>
          {/* R1: its name once given here (`PATCH /me`), else as the sign-in found it. */}
          <p className={cx(styles['account'])}>
            {accountName(savedName ? { ...account, fullName: savedName } : account)}
          </p>
          <Text tone="secondary">{BECOME_TEXTS.notYet}</Text>
        </Stack>

        {general && <Alert tone="danger">{general}</Alert>}

        <StepIn key={step}>
          {step === 'email' && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                askEmailCode();
              }}
            >
              <Stack gap="md">
                <Stack gap="xs">
                  {stepHeading(EMAIL_STEP_TITLE)}
                  <Text tone="secondary">{EMAIL_STEP_LINE}</Text>
                </Stack>
                {asked.askName && (
                  <Input
                    label="Nom complet"
                    autoComplete="name"
                    autoCapitalize="words"
                    placeholder="Prénom Nom"
                    {...emailProps('fullName')}
                  />
                )}
                <Input
                  label="E-mail (votre identifiant)"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="vous@gmail.com"
                  {...emailProps('email')}
                />
                <FieldSuggestion
                  text={emailHint ? emailSuggestionText(emailHint) : null}
                  actionLabel="Oui, corriger"
                  onAction={() => {
                    if (emailHint) setEmailField('email', emailHint);
                    setFocusNext({ selector: '[data-field="email"]' });
                  }}
                />
                {asked.askCurrentPassword && (
                  <PasswordInput
                    label="Mot de passe actuel"
                    autoComplete="current-password"
                    {...emailProps('currentPassword')}
                  />
                )}
                <Button type="submit" loading={busy} fullWidth>
                  {BECOME_TEXTS.askCode}
                </Button>
              </Stack>
            </form>
          )}

          {step === 'email-code' && (
            <EmailCodeStep
              email={address}
              onVerify={confirmEmail}
              onResend={sendEmailCode}
              onChangeEmail={() => {
                setStep('email');
                setFocusNext({ selector: '[data-field="email"]' });
              }}
            />
          )}

          {step === 'activity' && (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submitRestaurant();
              }}
            >
              <Stack gap="md">
                {stepHeading(SIGNUP_TEXTS.detailsTitle)}
                <RestaurantDetailsFields
                  values={restaurant}
                  neighbourhoods={neighbourhoods}
                  message={(field) => messageOf(checks, field)}
                  onChange={(field, patch) => {
                    const next = { ...restaurant, ...patch };
                    setRestaurant(next);
                    setChecks((c) => checkOnChange(c, field, next, restaurantRule));
                    setGeneral(null);
                  }}
                  onLeave={(field) =>
                    setChecks((c) => checkOnBlur(c, field, restaurant, restaurantRule))
                  }
                />
                <Button type="submit" loading={busy} fullWidth>
                  {BECOME_TEXTS.submit}
                </Button>
                {emailAsked && (
                  <Button type="button" variant="ghost" fullWidth disabled={busy} onClick={back}>
                    {SIGNUP_TEXTS.back}
                  </Button>
                )}
              </Stack>
            </form>
          )}
        </StepIn>

        <Button type="button" variant="ghost" fullWidth disabled={busy} onClick={cancel}>
          {BECOME_TEXTS.cancel}
        </Button>
      </Stack>
    </div>
  );
}
