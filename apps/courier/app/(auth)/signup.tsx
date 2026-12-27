import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useRouter } from 'expo-router';
import {
  AccessibilityInfo,
  BackHandler,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { ndjamenaDate, type CourierVehicle } from '@djafat/core';
import {
  acceptTeamSignIn,
  accountErrorMessage,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  codeCheckError,
  emailTypoCheck,
  groupPhoneInput,
  maskEmail,
  messageOf,
  passwordChecklist,
  signupFieldErrors,
  withServerErrors,
  type CourierField,
  type CourierFieldValues,
  type FieldChecks,
  type RegisterFormValues,
} from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import logo from '../../../../djafat/logo.png';
import { AccountCreated } from '../../components/AccountCreated';
import { AuthSplit, WIDE } from '../../components/AuthFrame';
import { BigButton } from '../../components/BigButton';
import { CourierDetailsFields } from '../../components/CourierDetailsFields';
import { EmailCodeStep } from '../../components/EmailCodeStep';
import { EmailSuggestion } from '../../components/EmailSuggestion';
import { FieldMessage, HelpLine, PasswordRules, StepIn } from '../../components/FormBits';
import { Icon } from '../../components/Icon';
import { PhoneInput } from '../../components/PhoneInput';
import { Screen } from '../../components/Screen';
import { StepBar } from '../../components/StepBar';
import { HELP_HREF, TERMS_URL, api } from '../../lib/api';
import { courierSessionKeeper } from '../../lib/auth-storage';
import { useAuth } from '../../lib/auth-context';
import {
  CODE_NOTICE,
  EMPTY_ACCOUNT,
  EMPTY_COURIER,
  courierFieldErrors,
  courierRegistration,
  signupBack,
  signupFieldRule,
  signupStepFields,
  signupStepView,
  stepOfRefusal,
  type CourierSignupField,
  type CourierSignupValues,
  type SignupStep,
} from '../../lib/signup';
import { takeFocus } from '../../lib/take-focus';

const SEND_FALLBACK = "L'inscription n'a pas pu être envoyée.";

/**
 * FEAT-046 (SPEC-046-01): « Devenir livreur » in the app — « Vous », then « Votre activité »,
 * then the code sent to the e-mail address. The right code creates the courier account and signs
 * the app in (the session kept as at sign-in, the device remembered), then « Compte livreur
 * créé » opens the dossier. Nothing here speaks of another portal (R6): the only link out is the
 * terms (FEAT-046-Q21).
 */
export default function SignupScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { signIn } = useAuth();
  const keeper = useMemo(() => courierSessionKeeper(signIn), [signIn]);
  const [step, setStep] = useState<SignupStep | 'done'>('account');
  const [account, setAccount] = useState<RegisterFormValues>(EMPTY_ACCOUNT);
  const [courier, setCourier] = useState<CourierFieldValues>(EMPTY_COURIER);
  const [birthDateTyped, setBirthDateTyped] = useState('');
  const [checks, setChecks] = useState<FieldChecks<CourierSignupField>>({});
  const [neighbourhoods, setNeighbourhoods] = useState<ReadonlyArray<{
    id: string;
    name: string;
  }> | null>(null);
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** R4, SC09: one sending at a time, even for two touches in a row. */
  const sending = useRef(false);
  const [registration, setRegistration] = useState<{
    readonly id: string;
    readonly email: string;
    readonly sentAt: number;
  } | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [created, setCreated] = useState<CourierVehicle | null>(null);
  /** After a step changes, the field that takes the focus once it is on screen. */
  const focusNext = useRef<CourierSignupField | null>(null);
  const refs: Partial<Record<CourierSignupField, RefObject<TextInput | null>>> = {
    fullName: useRef<TextInput>(null),
    phone: useRef<TextInput>(null),
    email: useRef<TextInput>(null),
    password: useRef<TextInput>(null),
    confirm: useRef<TextInput>(null),
    neighbourhoodOther: useRef<TextInput>(null),
    birthDate: useRef<TextInput>(null),
  };
  /** The choices of « Votre activité »: the first radio of each group, the terms' box. */
  const choiceRefs: Partial<Record<CourierSignupField, RefObject<View | null>>> = {
    vehicle: useRef<View>(null),
    neighbourhood: useRef<View>(null),
    acceptTerms: useRef<View>(null),
  };
  /** « Étape 1 sur 2 » or « Étape 2 sur 2 »: its title takes the focus when its step opens. */
  const stepHeading = useRef<View>(null);

  const values: CourierSignupValues = { account, courier };
  /** Each field's rule with N'Djamena's date of today (SPEC-046-01 R2, R3). */
  const rule = (field: CourierSignupField, v: CourierSignupValues) =>
    signupFieldRule(ndjamenaDate(new Date()))(field, v);

  // R3: the neighbourhoods, read when « Votre activité » first opens; unreadable, « Autre » stays.
  useEffect(() => {
    if (step !== 'activity' || neighbourhoods !== null) return undefined;
    let cancelled = false;
    api.auth.neighbourhoods().then(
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
  }, [step, neighbourhoods]);

  /**
   * The cursor on the field to correct (SPEC-046-01 « UI »): a text box, else the first radio of
   * its group or the terms' box — its message read out on a phone, where `announceForAccessibility`
   * speaks (in a browser it does nothing: the message's own alert is read).
   */
  function focusField(field: CourierSignupField, message: string) {
    const ref = refs[field];
    if (ref?.current) {
      ref.current.focus();
      return;
    }
    takeFocus(choiceRefs[field]?.current ?? null);
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }

  /** The step on screen at the last render. */
  const shownStep = useRef(step);
  // After each render: a field asked for by a step change is on screen now, and takes the cursor;
  // else a step that has just opened gives its title the focus (« Étape 2 sur 2, Votre activité »
  // read out; WCAG 2.4.3). The code's boxes and « Compte livreur créé » take it themselves.
  useEffect(() => {
    const opened = shownStep.current !== step;
    shownStep.current = step;
    const field = focusNext.current;
    if (field) {
      focusNext.current = null;
      focusField(field, messageOf(checks, field) ?? '');
    } else if (opened && (step === 'account' || step === 'activity')) {
      takeFocus(stepHeading.current);
    }
  });

  const changed = (field: CourierSignupField, next: CourierSignupValues) => {
    setChecks((c) => checkOnChange(c, field, next, rule));
    setGeneral(null);
  };
  const left = (field: CourierSignupField) => setChecks((c) => checkOnBlur(c, field, values, rule));

  const setAccountField = (field: keyof RegisterFormValues) => (text: string) => {
    const value = field === 'phone' ? groupPhoneInput(text) : text;
    const next: RegisterFormValues = { ...account, [field]: value };
    setAccount(next);
    changed(field, { account: next, courier });
    if (field === 'email') setEmailHint(null);
  };

  const setCourierField = (
    field: CourierField,
    patch: Partial<CourierFieldValues>,
    typed?: string,
  ) => {
    const next: CourierFieldValues = { ...courier, ...patch };
    setCourier(next);
    if (typed !== undefined) setBirthDateTyped(typed);
    changed(field, { account, courier: next });
  };

  /** SPEC-029-02 R4: true when every field of the step is right; else the first faulty one. */
  function readyToSend(fields: readonly CourierSignupField[]): boolean {
    const result = checkOnSubmit(checks, fields, values, rule);
    setChecks(result.checks);
    const first = result.problems[0];
    if (first === undefined) return true;
    focusField(first, result.checks[first]?.message ?? '');
    return false;
  }

  /** R2: « Continuer » checks « Vous » only; nothing is sent. A mistyped address stops it once. */
  function continueToActivity() {
    setGeneral(null);
    if (!readyToSend(signupStepFields('account', courier.neighbourhood))) return;
    const typo = emailTypoCheck(account.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    if (typo.suggestion) return;
    setNotice(null);
    setStep('activity');
  }

  /** R4: « Créer mon compte » — one request; a refusal reopens the step of its field (SC06). */
  function createAccount() {
    if (sending.current) return;
    setGeneral(null);
    if (!readyToSend(signupStepFields('activity', courier.neighbourhood))) return;
    sending.current = true;
    setBusy(true);
    void (async () => {
      try {
        const { registrationId } = await api.auth.register(
          courierRegistration({ account, courier }),
        );
        setRegistration({
          id: registrationId,
          email: account.email.trim().toLowerCase(),
          sentAt: Date.now(),
        });
        setCode('');
        setCodeError(null);
        setNotice(null);
        setStep('code');
      } catch (err) {
        const mapped = signupFieldErrors(err, SEND_FALLBACK);
        const refused = courierFieldErrors(mapped.fields);
        setChecks((c) => withServerErrors(c, refused));
        setGeneral(mapped.general);
        const back = stepOfRefusal(mapped.fields);
        if (back) {
          setStep(back);
          const first = signupStepFields(back, courier.neighbourhood).find((f) => refused[f]);
          if (first) focusNext.current = first;
        }
      } finally {
        sending.current = false;
        setBusy(false);
      }
    })();
  }

  /** R5: the right code creates the account and signs the app in; a refused code goes under the boxes. */
  function verify(typed: string) {
    if (!registration || sending.current) return;
    sending.current = true;
    setBusy(true);
    setCodeError(null);
    setGeneral(null);
    setNotice(null);
    void (async () => {
      try {
        const result = await api.auth.verifyRegistration(registration.id, typed);
        if ((await acceptTeamSignIn(result, keeper)) === 'signed_in') {
          setCreated(courier.vehicle ?? 'moto');
          setStep('done');
        } else {
          setGeneral(keeper.deniedMessage);
        }
      } catch (err) {
        const refusal = codeCheckError(err);
        setCodeError(refusal.underCode);
        setGeneral(refusal.general);
      } finally {
        sending.current = false;
        setBusy(false);
      }
    })();
  }

  function resend() {
    if (!registration) return;
    setGeneral(null);
    void (async () => {
      try {
        await api.auth.resendRegistration(registration.id);
        setRegistration({ ...registration, sentAt: Date.now() });
        setNotice('Un nouveau code vient de partir.');
      } catch (err) {
        setGeneral(accountErrorMessage(err, "Impossible d'envoyer le code."));
      }
    })();
  }

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  }

  /**
   * R8, SC10: « Retour » — the code back to « Votre activité » (a new « Créer mon compte » sends
   * a new code), that step back to « Vous », « Vous » back to the sign-in. Nothing typed is lost.
   */
  function back() {
    if (step === 'done') return;
    const to = signupBack(step);
    if (to === 'login') {
      leave();
      return;
    }
    if (step === 'code') setRegistration(null);
    setGeneral(null);
    setNotice(null);
    setCodeError(null);
    setStep(to);
  }
  const backRef = useRef(back);
  backRef.current = back;

  // R8: Android's back button walks the steps back; the account made, it stays on the screen.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'done') return true;
      if (step === 'account') return false;
      backRef.current();
      return true;
    });
    return () => subscription.remove();
  }, [step]);

  const eye = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showPassword ? 'Masquer : Mot de passe' : 'Afficher : Mot de passe'}
      hitSlop={8}
      onPress={() => setShowPassword((v) => !v)}
      style={styles.eye}
    >
      <Icon name={showPassword ? 'eye-off' : 'eye'} color={tokens.color.text.brand} size={16} />
      <Text style={styles.toggle}>{showPassword ? 'Masquer' : 'Afficher'}</Text>
    </Pressable>
  );

  const message = (field: CourierSignupField) => messageOf(checks, field);
  const inputStyle = (field: CourierSignupField) => [
    styles.input,
    message(field) ? styles.inputInvalid : null,
  ];

  const content = (
    <>
      <View style={styles.header}>
        {/* FEAT-025 (SPEC-025-02 R12): the logo from djafat/, as it is, on white. */}
        <Image
          source={logo}
          style={styles.logo}
          resizeMode="contain"
          accessible
          accessibilityLabel="DJAFAT"
        />
        <Text style={styles.title} accessibilityRole="header">
          Livreur
        </Text>
        {step === 'account' || step === 'activity' ? (
          <Text style={styles.subtitle}>Créer votre compte livreur.</Text>
        ) : null}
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
        {step === 'account' && (
          <View style={styles.form}>
            <StepBar ref={stepHeading} view={signupStepView('account')} count={2} />
            <Text style={styles.label}>Nom complet</Text>
            <TextInput
              ref={refs.fullName}
              style={inputStyle('fullName')}
              value={account.fullName}
              onChangeText={setAccountField('fullName')}
              onBlur={() => left('fullName')}
              placeholder="Prénom Nom"
              placeholderTextColor={tokens.color.text.muted}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              accessibilityLabel="Nom complet"
              autoFocus
            />
            <FieldMessage message={message('fullName')} />
            <Text style={styles.label}>Numéro de téléphone</Text>
            <PhoneInput
              label="Numéro de téléphone"
              inputStyle={styles.input}
              inputRef={refs.phone}
              error={message('phone') ?? null}
              value={account.phone}
              onChangeText={setAccountField('phone')}
              onBlur={() => left('phone')}
              placeholder="66 12 34 56"
              autoComplete="tel"
            />
            <Text style={styles.label}>E-mail (votre identifiant)</Text>
            <TextInput
              ref={refs.email}
              style={inputStyle('email')}
              value={account.email}
              onChangeText={setAccountField('email')}
              onBlur={() => left('email')}
              placeholder="vous@gmail.com"
              placeholderTextColor={tokens.color.text.muted}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel="E-mail (votre identifiant)"
            />
            <FieldMessage message={message('email')} />
            <EmailSuggestion
              suggestion={emailHint}
              onAccept={(address) => {
                setAccountField('email')(address);
                refs.email?.current?.focus();
              }}
            />
            <View style={styles.labelRow}>
              <Text style={styles.label}>Mot de passe (8 caractères minimum)</Text>
              {eye}
            </View>
            <TextInput
              ref={refs.password}
              style={inputStyle('password')}
              value={account.password}
              onChangeText={setAccountField('password')}
              onBlur={() => left('password')}
              secureTextEntry={!showPassword}
              textContentType="newPassword"
              autoComplete="password-new"
              autoCapitalize="none"
              accessibilityLabel="Mot de passe (8 caractères minimum)"
            />
            <FieldMessage message={message('password')} />
            <PasswordRules
              rules={passwordChecklist(account.password, {
                email: account.email.trim().toLowerCase(),
                phone: account.phone,
                fullName: account.fullName,
              })}
            />
            <Text style={styles.label}>Confirmer le mot de passe</Text>
            <TextInput
              ref={refs.confirm}
              style={inputStyle('confirm')}
              value={account.confirm}
              onChangeText={setAccountField('confirm')}
              onBlur={() => left('confirm')}
              secureTextEntry={!showPassword}
              textContentType="newPassword"
              autoComplete="password-new"
              autoCapitalize="none"
              accessibilityLabel="Confirmer le mot de passe"
            />
            <FieldMessage message={message('confirm')} />
            <BigButton label="Continuer" onPress={continueToActivity} />
            <Link href="/login" replace asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Vous avez déjà un compte ? Se connecter"
                style={styles.signin}
              >
                <Text style={styles.signinText}>
                  Vous avez déjà un compte ? <Text style={styles.signinLink}>Se connecter</Text>
                </Text>
              </Pressable>
            </Link>
          </View>
        )}

        {step === 'activity' && (
          <View style={styles.form}>
            <StepBar ref={stepHeading} view={signupStepView('activity')} count={2} />
            <CourierDetailsFields
              values={courier}
              birthDateTyped={birthDateTyped}
              neighbourhoods={neighbourhoods}
              message={(field) => message(field)}
              onChange={setCourierField}
              onBlur={left}
              refs={{
                neighbourhoodOther: refs.neighbourhoodOther!,
                birthDate: refs.birthDate!,
                vehicle: choiceRefs.vehicle!,
                neighbourhood: choiceRefs.neighbourhood!,
                acceptTerms: choiceRefs.acceptTerms!,
              }}
              termsUrl={TERMS_URL}
            />
            <BigButton label="Créer mon compte" onPress={createAccount} loading={busy} />
            <Text style={styles.hint}>{CODE_NOTICE}</Text>
            <BigButton label="Retour" variant="ghost" onPress={back} />
          </View>
        )}

        {step === 'code' && registration && (
          <EmailCodeStep
            title="Vérifiez votre e-mail"
            intro={`Entrez le code à 6 chiffres envoyé à ${maskEmail(registration.email)} (valable 5 min).`}
            code={code}
            onCodeChange={(next) => {
              setCode(next);
              setCodeError(null);
            }}
            onVerify={verify}
            onResend={resend}
            onEditEmail={() => {
              setRegistration(null);
              setGeneral(null);
              setNotice(null);
              focusNext.current = 'email';
              setStep('account');
            }}
            busy={busy}
            codeError={codeError}
            sentAt={registration.sentAt}
          />
        )}

        {step === 'done' && created && (
          <AccountCreated vehicle={created} onComplete={() => router.replace('/onboarding')} />
        )}
      </StepIn>

      <HelpLine href={HELP_HREF} />
    </>
  );

  // R7 (SPEC-029-01 R1): from 905 px, the sign-in's photo, then the form; under, the form alone —
  // at most 440 px wide either way (FEAT-046-Q32). One tree at every width (FEAT-046-Q36).
  return (
    <AuthSplit wide={width >= WIDE}>
      <Screen background="surface">
        <View style={styles.formColumn}>{content}</View>
      </Screen>
    </AuthSplit>
  );
}

const styles = StyleSheet.create({
  formColumn: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  header: { marginTop: tokens.space['10'], marginBottom: tokens.space['6'] },
  logo: {
    // djafat/logo.png is 2023 × 777: 40 px tall keeps its proportions.
    height: 40,
    width: Math.round((40 * 2023) / 777),
    marginBottom: tokens.space['3'],
  },
  title: {
    fontSize: tokens.type.size.display,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  subtitle: {
    marginTop: tokens.space['2'],
    fontSize: tokens.type.size.body,
    color: tokens.color.text.secondary,
  },
  form: { gap: tokens.space['4'] },
  label: { fontSize: tokens.type.size.label, fontWeight: '600', color: tokens.color.text.primary },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.space['2'],
  },
  // SPEC-033-07: a 44 px target, which `hitSlop` does not give in a browser; the negative margins
  // keep the row as tall as its words, the target reaching into the gaps around it.
  eye: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['1'],
    minHeight: 44,
    marginVertical: -12,
  },
  toggle: {
    fontSize: tokens.type.size.label,
    fontWeight: '600',
    color: tokens.color.text.brand,
  },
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
  hint: { fontSize: tokens.type.size.caption, color: tokens.color.text.secondary },
  noticeBox: {
    backgroundColor: tokens.color.state.infoBg,
    borderRadius: tokens.radius.md,
    padding: tokens.space['3'],
    marginBottom: tokens.space['4'],
  },
  noticeText: { color: tokens.color.state.info, fontSize: tokens.type.size.body },
  errorBox: {
    backgroundColor: tokens.color.state.dangerBg,
    borderRadius: tokens.radius.md,
    padding: tokens.space['3'],
    marginBottom: tokens.space['4'],
  },
  errorText: { color: tokens.color.state.danger, fontSize: tokens.type.size.body },
  signin: { minHeight: 44, justifyContent: 'center', marginTop: tokens.space['2'] },
  signinText: {
    textAlign: 'center',
    fontSize: tokens.type.size.body,
    color: tokens.color.text.secondary,
  },
  signinLink: { color: tokens.color.text.brand, fontWeight: '700' },
});
