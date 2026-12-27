import { useEffect, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, BackHandler, StyleSheet, Text, TextInput, View } from 'react-native';
import { ndjamenaDate, type CourierVehicle } from '@djafat/core';
import {
  accountErrorMessage,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  courierSignupFields,
  emailChangeErrors,
  emailTypoCheck,
  fieldErrorsFromApi,
  loginEmailError,
  loginPasswordError,
  maskEmail,
  messageOf,
  personNameError,
  validateCourierFields,
  withServerErrors,
  type CourierField,
  type CourierFieldValues,
  type FieldChecks,
  type TeamSessionKeeper,
} from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { TERMS_URL } from '../lib/api';
import {
  BECOME_TITLE,
  COURIER_RELOGIN_MESSAGE,
  EMAIL_STEP_LINE,
  EMAIL_STEP_TITLE,
  NOT_YET_COURIER,
  SESSION_EXPIRED_MESSAGE,
  accountName,
  becomeBack,
  becomeCourier,
  emailCodeRefusal,
  emailStepFields,
  firstBecomeStep,
  type BecomeStep,
} from '../lib/become';
import type { HeldSession } from '../lib/held-session';
import { EMPTY_COURIER, signupStepFields } from '../lib/signup';
import { takeFocus } from '../lib/take-focus';
import { AccountCreated } from './AccountCreated';
import { BigButton } from './BigButton';
import { CourierDetailsFields } from './CourierDetailsFields';
import { EmailCodeStep } from './EmailCodeStep';
import { EmailSuggestion } from './EmailSuggestion';
import { FieldMessage, StepIn } from './FormBits';

type EmailField = 'fullName' | 'email' | 'currentPassword';
interface EmailValues {
  readonly fullName: string;
  readonly email: string;
  readonly currentPassword: string;
}
type Step = BecomeStep | 'done' | 'revoked';

const SEND_FALLBACK = 'La demande n’a pas pu être envoyée.';

/**
 * FEAT-046 (SPEC-046-02): « Devenir livreur avec ce compte », in place of the refusal — the
 * account that signed in without the courier role, its session held in memory (`held`). The
 * address and its code first when the account has none confirmed (the name too when it has
 * none), then « Votre activité » and « Devenir livreur »; then « Compte livreur créé ».
 * « Annuler », at every step, closes the held session and brings the sign-in form back.
 */
export function BecomeCourier({
  held,
  keeper,
  onComplete,
  onLeave,
}: {
  readonly held: HeldSession;
  /** The sign-in's keeper: the session and the device token are stored through it, at the end only. */
  readonly keeper: TeamSessionKeeper;
  /** « Compléter mon dossier ». */
  readonly onComplete: () => void;
  /** Back to the sign-in form, with a message or none (« Annuler »). */
  readonly onLeave: (message: string | null) => void;
}) {
  const account = held.signedIn.user;
  const asked = emailStepFields(account);
  const [step, setStep] = useState<Step>(() => firstBecomeStep(account));
  /** R8: whether the address step is part of this account's way (« Retour » goes back to it). */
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
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState(0);
  const [courier, setCourier] = useState<CourierFieldValues>(EMPTY_COURIER);
  const [birthDateTyped, setBirthDateTyped] = useState('');
  const [courierChecks, setCourierChecks] = useState<FieldChecks<CourierField>>({});
  const [neighbourhoods, setNeighbourhoods] = useState<ReadonlyArray<{
    id: string;
    name: string;
  }> | null>(null);
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** R3: one sending at a time, even for two touches in a row. */
  const sending = useRef(false);
  const [created, setCreated] = useState<CourierVehicle | null>(null);
  const refs = {
    fullName: useRef<TextInput>(null),
    email: useRef<TextInput>(null),
    currentPassword: useRef<TextInput>(null),
    neighbourhoodOther: useRef<TextInput>(null),
    birthDate: useRef<TextInput>(null),
  };
  /** The choices of « Votre activité »: the first radio of each group, the terms' box. */
  const choiceRefs: Partial<Record<CourierField, RefObject<View | null>>> = {
    vehicle: useRef<View>(null),
    neighbourhood: useRef<View>(null),
    acceptTerms: useRef<View>(null),
  };
  /** « Devenir livreur avec ce compte », then the title of the step on screen. */
  const title = useRef<Text>(null);
  const stepTitle = useRef<Text>(null);

  // R3: the neighbourhoods, read when « Votre activité » first opens; unreadable, « Autre » stays.
  useEffect(() => {
    if (step !== 'activity' || neighbourhoods !== null) return undefined;
    let cancelled = false;
    held.api.auth.neighbourhoods().then(
      (res) => {
        if (!cancelled) setNeighbourhoods(res.neighbourhoods);
      },
      () => {
        if (!cancelled) setNeighbourhoods([]);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [step, neighbourhoods, held]);

  /* ── the address step (R2) ── */

  const emailRule = (field: EmailField, v: EmailValues): string | null => {
    switch (field) {
      case 'fullName':
        return asked.askName ? personNameError(v.fullName) : null;
      case 'email':
        return loginEmailError(v.email);
      case 'currentPassword':
        return asked.askCurrentPassword ? loginPasswordError(v.currentPassword) : null;
    }
  };
  const emailFields: EmailField[] = [
    ...(asked.askName ? (['fullName'] as const) : []),
    'email',
    ...(asked.askCurrentPassword ? (['currentPassword'] as const) : []),
  ];
  const setEmailField = (field: EmailField) => (text: string) => {
    const next = { ...emailValues, [field]: text };
    setEmailValues(next);
    setEmailChecks((c) => checkOnChange(c, field, next, emailRule));
    setGeneral(null);
    if (field === 'email') setEmailHint(null);
  };
  const leftEmail = (field: EmailField) =>
    setEmailChecks((c) => checkOnBlur(c, field, emailValues, emailRule));

  function announce(field: { current: TextInput | null } | undefined, message: string) {
    if (field?.current) field.current.focus();
    else if (message) AccessibilityInfo.announceForAccessibility(message);
  }

  /**
   * The cursor on a field of « Votre activité » to correct (SPEC-046-01 « UI »): a text box, else
   * the first radio of its group or the terms' box — its message read out on a phone, where
   * `announceForAccessibility` speaks (in a browser the message's own alert is read).
   */
  function focusCourierField(field: CourierField, message: string) {
    const box =
      field === 'neighbourhoodOther'
        ? refs.neighbourhoodOther
        : field === 'birthDate'
          ? refs.birthDate
          : null;
    if (box?.current) {
      box.current.focus();
      return;
    }
    takeFocus(choiceRefs[field]?.current ?? null);
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }

  /** The address the code goes to, as the server keeps it. */
  const address = emailValues.email.trim().toLowerCase();

  /** SC07, « Modifier l’adresse e-mail »: back on the address step, the address takes the cursor. */
  const focusEmail = useRef(false);
  /** The step on screen at the last render; null before the first. */
  const shownStep = useRef<Step | null>(null);
  // SPEC-046-02 « UI »: the screen's title takes the focus when it opens in place of the form, then
  // each step that opens gives its own title the focus (WCAG 2.4.3); the code's boxes take it
  // themselves, « Compte livreur créé » too.
  useEffect(() => {
    const before = shownStep.current;
    shownStep.current = step;
    if (focusEmail.current && step === 'email') {
      focusEmail.current = false;
      refs.email.current?.focus();
      return;
    }
    if (before === step) return;
    if (before === null || step === 'revoked') takeFocus(title.current);
    else if (step === 'email' || step === 'activity') takeFocus(stepTitle.current);
  });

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
    setSentAt(Date.now());
  }

  /** R2: « Recevoir le code » — the name first (`PATCH /me`), then the code (`POST /me/email`). */
  function askEmailCode() {
    if (sending.current) return;
    setGeneral(null);
    setNotice(null);
    const result = checkOnSubmit(emailChecks, emailFields, emailValues, emailRule);
    setEmailChecks(result.checks);
    const first = result.problems[0];
    if (first !== undefined) {
      announce(refs[first], result.checks[first]?.message ?? '');
      return;
    }
    const typo = emailTypoCheck(emailValues.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    if (typo.suggestion) return;
    sending.current = true;
    setBusy(true);
    void (async () => {
      try {
        await sendEmailCode();
        setCode('');
        setCodeError(null);
        setStep('email-code');
      } catch (err) {
        // SC07: an address another account holds, a wrong current password — under their field;
        // a name the server refused, under the name.
        const name = fieldErrorsFromApi(err, ['fullName'] as const, SEND_FALLBACK);
        const mapped = emailChangeErrors(err, SEND_FALLBACK);
        const refused: Partial<Record<EmailField, string>> = name.fields.fullName
          ? { fullName: name.fields.fullName }
          : mapped.fields;
        setEmailChecks((c) => withServerErrors(c, refused));
        setGeneral(name.fields.fullName ? null : mapped.general);
        const first = emailFields.find((field) => refused[field]);
        if (first) announce(refs[first], '');
      } finally {
        sending.current = false;
        setBusy(false);
      }
    })();
  }

  function resendEmailCode() {
    setGeneral(null);
    void (async () => {
      try {
        await sendEmailCode();
        setNotice('Un nouveau code vient de partir.');
      } catch (err) {
        setGeneral(accountErrorMessage(err, "Impossible d'envoyer le code."));
      }
    })();
  }

  /** R2: the right code confirms the address (`POST /me/email/verify`); then « Votre activité ». */
  function confirmEmail(typed: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setCodeError(null);
    setGeneral(null);
    setNotice(null);
    void (async () => {
      try {
        await held.api.auth.confirmEmail(address, typed);
        setStep('activity');
      } catch (err) {
        const refusal = emailCodeRefusal(err);
        if (refusal.takenAddress) {
          // SC07 (FEAT-046-Q35): another account's address — back to it, the words under it.
          setEmailChecks((c) => withServerErrors(c, { email: refusal.takenAddress! }));
          focusEmail.current = true;
          setStep('email');
        } else {
          setCodeError(refusal.underCode);
          setGeneral(refusal.general);
        }
      } finally {
        sending.current = false;
        setBusy(false);
      }
    })();
  }

  /* ── « Votre activité » and « Devenir livreur » (R3, R4) ── */

  const courierRule = (field: CourierField, v: CourierFieldValues): string | null =>
    validateCourierFields(v, ndjamenaDate(new Date()))[field] ?? null;
  const setCourierField = (
    field: CourierField,
    patch: Partial<CourierFieldValues>,
    typed?: string,
  ) => {
    const next = { ...courier, ...patch };
    setCourier(next);
    if (typed !== undefined) setBirthDateTyped(typed);
    setCourierChecks((c) => checkOnChange(c, field, next, courierRule));
    setGeneral(null);
  };
  const leftCourier = (field: CourierField) =>
    setCourierChecks((c) => checkOnBlur(c, field, courier, courierRule));

  function submitBecome() {
    if (sending.current) return;
    setGeneral(null);
    const fields = signupStepFields('activity', courier.neighbourhood) as readonly CourierField[];
    const result = checkOnSubmit(courierChecks, fields, courier, courierRule);
    setCourierChecks(result.checks);
    const first = result.problems[0];
    if (first !== undefined) {
      focusCourierField(first, result.checks[first]?.message ?? '');
      return;
    }
    const vehicle = courier.vehicle;
    if (!vehicle) return;
    sending.current = true;
    setBusy(true);
    void (async () => {
      try {
        const outcome = await becomeCourier(
          {
            becomeCourier: (input) => held.api.auth.becomeCourier(input),
            me: () => held.api.auth.me(),
            renew: () => held.renew(),
          },
          courierSignupFields(courier),
        );
        switch (outcome.kind) {
          case 'courier': {
            // R4: the held client is forgotten before the app's own client takes the session.
            held.forget();
            await keeper.saveSession({ ...held.signedIn, ...outcome.tokens, user: outcome.user });
            if (held.signedIn.deviceToken) await keeper.saveDeviceToken(held.signedIn.deviceToken);
            setCreated(vehicle);
            setStep('done');
            break;
          }
          case 'relogin':
            held.forget();
            onLeave(COURIER_RELOGIN_MESSAGE);
            break;
          case 'expired':
            // « Erreurs »: as when the held client finds the session refused (`onExpired`).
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
          case 'refused': {
            setCourierChecks((c) => withServerErrors(c, outcome.fields));
            setGeneral(outcome.general);
            // Under its field, the cursor on it (SPEC-046-01 « UI »).
            const refused = fields.find((field) => outcome.fields[field]);
            if (refused) focusCourierField(refused, outcome.fields[refused] ?? '');
            break;
          }
        }
      } catch (err) {
        // SC08: the network (or another trouble) at the top; nothing typed is lost.
        setGeneral(accountErrorMessage(err, SEND_FALLBACK));
      } finally {
        sending.current = false;
        setBusy(false);
      }
    })();
  }

  /** R5: « Annuler » — the held session closed on the server, then the sign-in form. */
  function cancel() {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    void held.close().finally(() => {
      sending.current = false;
      onLeave(null);
    });
  }

  /** R8, SC09: back to the previous step of this screen; at the first one, « Annuler ». */
  function back() {
    if (step === 'done') return;
    const to = step === 'revoked' ? 'cancel' : becomeBack(step, emailAsked);
    if (to === 'cancel') {
      cancel();
      return;
    }
    setGeneral(null);
    setNotice(null);
    setCodeError(null);
    setStep(to);
  }
  const backRef = useRef(back);
  backRef.current = back;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step !== 'done') backRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  if (step === 'done' && created) {
    return <AccountCreated vehicle={created} onComplete={onComplete} />;
  }

  const cancelButton = (
    <BigButton label="Annuler" variant="ghost" onPress={cancel} disabled={busy} />
  );
  const emailMessage = (field: EmailField) => messageOf(emailChecks, field);

  return (
    <View style={styles.become}>
      <View style={styles.intro}>
        <Text ref={title} style={styles.title} accessibilityRole="header">
          {BECOME_TITLE}
        </Text>
        {/* R1: its name once given here (`PATCH /me`), else as the sign-in found it. */}
        <Text style={styles.account}>
          {accountName(savedName ? { ...account, fullName: savedName } : account)}
        </Text>
        <Text style={styles.text}>{NOT_YET_COURIER}</Text>
      </View>

      {notice && !general ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}
      {general ? (
        <View style={styles.errorBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{general}</Text>
        </View>
      ) : null}

      <StepIn key={step}>
        {step === 'email' && (
          <View style={styles.form}>
            <Text ref={stepTitle} style={styles.stepTitle} accessibilityRole="header">
              {EMAIL_STEP_TITLE}
            </Text>
            {asked.askName ? (
              <>
                <Text style={styles.label}>Nom complet</Text>
                <TextInput
                  ref={refs.fullName}
                  style={[styles.input, emailMessage('fullName') ? styles.inputInvalid : null]}
                  value={emailValues.fullName}
                  onChangeText={setEmailField('fullName')}
                  onBlur={() => leftEmail('fullName')}
                  placeholder="Prénom Nom"
                  placeholderTextColor={tokens.color.text.muted}
                  autoComplete="name"
                  textContentType="name"
                  autoCapitalize="words"
                  accessibilityLabel="Nom complet"
                />
                <FieldMessage message={emailMessage('fullName')} />
              </>
            ) : null}
            <Text style={styles.label}>E-mail (votre identifiant)</Text>
            <TextInput
              ref={refs.email}
              style={[styles.input, emailMessage('email') ? styles.inputInvalid : null]}
              value={emailValues.email}
              onChangeText={setEmailField('email')}
              onBlur={() => leftEmail('email')}
              placeholder="vous@gmail.com"
              placeholderTextColor={tokens.color.text.muted}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="E-mail (votre identifiant)"
            />
            <FieldMessage message={emailMessage('email')} />
            <EmailSuggestion
              suggestion={emailHint}
              onAccept={(suggested) => {
                setEmailField('email')(suggested);
                refs.email.current?.focus();
              }}
            />
            {asked.askCurrentPassword ? (
              <>
                <Text style={styles.label}>Mot de passe actuel</Text>
                <TextInput
                  ref={refs.currentPassword}
                  style={[
                    styles.input,
                    emailMessage('currentPassword') ? styles.inputInvalid : null,
                  ]}
                  value={emailValues.currentPassword}
                  onChangeText={setEmailField('currentPassword')}
                  onBlur={() => leftEmail('currentPassword')}
                  secureTextEntry
                  textContentType="password"
                  autoComplete="password"
                  autoCapitalize="none"
                  accessibilityLabel="Mot de passe actuel"
                />
                <FieldMessage message={emailMessage('currentPassword')} />
              </>
            ) : null}
            <Text style={styles.hint}>{EMAIL_STEP_LINE}</Text>
            <BigButton label="Recevoir le code" onPress={askEmailCode} loading={busy} />
            {cancelButton}
          </View>
        )}

        {step === 'email-code' && (
          <View style={styles.form}>
            <EmailCodeStep
              title="Vérifiez votre e-mail"
              intro={`Entrez le code à 6 chiffres envoyé à ${maskEmail(address)} (valable 5 min).`}
              code={code}
              onCodeChange={(next) => {
                setCode(next);
                setCodeError(null);
              }}
              onVerify={confirmEmail}
              onResend={resendEmailCode}
              onEditEmail={() => {
                setGeneral(null);
                setNotice(null);
                focusEmail.current = true;
                setStep('email');
              }}
              busy={busy}
              codeError={codeError}
              sentAt={sentAt}
            />
            {cancelButton}
          </View>
        )}

        {step === 'activity' && (
          <View style={styles.form}>
            <Text ref={stepTitle} style={styles.stepTitle} accessibilityRole="header">
              Votre activité
            </Text>
            <CourierDetailsFields
              values={courier}
              birthDateTyped={birthDateTyped}
              neighbourhoods={neighbourhoods}
              message={(field) => messageOf(courierChecks, field)}
              onChange={setCourierField}
              onBlur={leftCourier}
              refs={{
                neighbourhoodOther: refs.neighbourhoodOther,
                birthDate: refs.birthDate,
                vehicle: choiceRefs.vehicle!,
                neighbourhood: choiceRefs.neighbourhood!,
                acceptTerms: choiceRefs.acceptTerms!,
              }}
              termsUrl={TERMS_URL}
            />
            <BigButton label="Devenir livreur" onPress={submitBecome} loading={busy} />
            {cancelButton}
          </View>
        )}

        {step === 'revoked' && <View style={styles.form}>{cancelButton}</View>}
      </StepIn>
    </View>
  );
}

const styles = StyleSheet.create({
  become: { gap: tokens.space['4'] },
  intro: { gap: tokens.space['1'] },
  title: { fontSize: tokens.type.size.h1, fontWeight: '800', color: tokens.color.text.primary },
  account: { fontSize: tokens.type.size.body, fontWeight: '700', color: tokens.color.text.primary },
  text: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  stepTitle: { fontSize: tokens.type.size.h2, fontWeight: '700', color: tokens.color.text.primary },
  form: { gap: tokens.space['4'] },
  label: { fontSize: tokens.type.size.label, fontWeight: '600', color: tokens.color.text.primary },
  hint: { fontSize: tokens.type.size.caption, color: tokens.color.text.secondary },
  input: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space['4'],
    fontSize: tokens.type.size.h2,
    color: tokens.color.text.primary,
    backgroundColor: tokens.color.bg.surface,
  },
  inputInvalid: { borderWidth: 2, borderColor: tokens.color.state.danger },
  noticeBox: {
    backgroundColor: tokens.color.state.infoBg,
    borderRadius: tokens.radius.md,
    padding: tokens.space['3'],
  },
  noticeText: { color: tokens.color.state.info, fontSize: tokens.type.size.body },
  errorBox: {
    backgroundColor: tokens.color.state.dangerBg,
    borderRadius: tokens.radius.md,
    padding: tokens.space['3'],
  },
  errorText: { color: tokens.color.state.danger, fontSize: tokens.type.size.body },
});
