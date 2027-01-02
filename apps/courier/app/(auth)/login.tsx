import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import {
  LOGIN_STEP_TITLES,
  RESEND_COOLDOWN_SECONDS,
  accountErrorMessage,
  channelButtons,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  emailTypoCheck,
  groupPhoneInput,
  holdSession,
  loginEmailError,
  loginPasswordError,
  messageOf,
  passwordChecklist,
  smsPhoneError,
  teamPasswordLogin,
  teamResetPassword,
  teamVerifyCode,
  teamVerifyEmailCode,
  teamVerifyPhoneCode,
  teamWhatsappSignIn,
  validateNewPassword,
  withServerErrors,
  type ChannelButton,
  type FieldChecks,
  type HeldSession,
  type SignedIn,
} from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { AuthFrame, AuthPair, AuthSeparator, ChannelRow } from '../../components/AuthFrame';
import { AuthNotice } from '../../components/AuthNotice';
import { BecomeCourier } from '../../components/BecomeCourier';
import { BigButton } from '../../components/BigButton';
import { CodeBoxes } from '../../components/CodeBoxes';
import { EmailSuggestion } from '../../components/EmailSuggestion';
import { FieldMessage, HelpLine, PasswordRules, StepIn } from '../../components/FormBits';
import { PasswordBox } from '../../components/PasswordBox';
import { PhoneInput } from '../../components/PhoneInput';
import { WhatsappLogin } from '../../components/WhatsappLogin';
import { authFields } from '../../components/auth-fields';
import { HELP_HREF, api, createHeldClient } from '../../lib/api';
import { courierSessionKeeper, loadDeviceToken } from '../../lib/auth-storage';
import { useAuth } from '../../lib/auth-context';
import { authLayout } from '../../lib/auth-layout';
import { SESSION_EXPIRED_MESSAGE } from '../../lib/become';

type Step =
  | { readonly kind: 'password' }
  | { readonly kind: 'code'; readonly challengeId: string; readonly destination: string }
  | { readonly kind: 'forgot' }
  | { readonly kind: 'reset' }
  /** FEAT-055 (SPEC-021-02 R5): a code alone by e-mail — the address, then the code. */
  | { readonly kind: 'email' }
  | { readonly kind: 'email-code' }
  | { readonly kind: 'phone' }
  | { readonly kind: 'phone-code' }
  /** FEAT-023 (SPEC-023-07): the code to send on WhatsApp. */
  | { readonly kind: 'whatsapp' }
  /** FEAT-046 (SPEC-046-02): an account without the courier role, its session held in memory. */
  | { readonly kind: 'become'; readonly held: HeldSession };

/** FEAT-029 (SPEC-029-02): the fields whose messages follow the shared rule. */
type Field = 'email' | 'password' | 'phone' | 'newPassword' | 'confirm';
interface Values {
  readonly email: string;
  readonly password: string;
  readonly phone: string;
  readonly newPassword: string;
  readonly confirm: string;
}

const HOME = '/home';
const FALLBACK = 'Connexion impossible pour le moment.';

/**
 * Courier login (Bloc 11, docs/04 §4.7; FEAT-021, SPEC-021-04): e-mail and
 * password with the FEAT-020 rules — a code by e-mail on a device this app
 * does not remember, « Mot de passe oublié ? » — and the phone code only when
 * the server offers SMS or WhatsApp (SPEC-021-02 R5). An account without the
 * `courier` role is refused HERE and nothing is kept: every `/couriers/me/*`
 * call would fail anyway.
 *
 * FEAT-055 (SPEC-055-01): the white card every portal shares, its switch to the sign-up.
 *
 * FEAT-029: the help line (SPEC-029-01), the
 * messages shown when a field is left (SPEC-029-02), the code in six boxes, the
 * drawn eye and the new password's rules, the number grouped (SPEC-029-03), and
 * each step slides in (SPEC-029-04 R7).
 *
 * FEAT-046: the app has its own sign-up (SPEC-046-01 R1), and an account without the courier role is no longer refused:
 * its session is held in memory and « Devenir livreur avec ce compte » opens
 * instead (SPEC-046-02).
 */
export default function LoginScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { signIn } = useAuth();
  const [step, setStep] = useState<Step>({ kind: 'password' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  /** SPEC-055-01 R9: nothing takes the focus on arrival; a step one chooses does. */
  const [navigated, setNavigated] = useState(false);
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [checks, setChecks] = useState<FieldChecks<Field>>({});
  const [phone, setPhone] = useState('');
  const [codeButtons, setCodeButtons] = useState<ChannelButton[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const refs = {
    email: useRef<TextInput>(null),
    password: useRef<TextInput>(null),
    phone: useRef<TextInput>(null),
    newPassword: useRef<TextInput>(null),
    confirm: useRef<TextInput>(null),
  };

  useEffect(() => {
    let cancelled = false;
    api.auth.methods().then(
      (res) => {
        if (!cancelled) setCodeButtons(channelButtons(res.methods));
      },
      () => {
        if (!cancelled) setCodeButtons(channelButtons(null));
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const whatsappAvailable = codeButtons.some((b) => b.id === 'whatsapp' && b.enabled);
  const values: Values = { email, password, phone, newPassword, confirm };

  /** Each field's rule — the words stay those of `@djafat/sdk` (SPEC-029-02 R6, R8). */
  const rule = (field: Field, v: Values): string | null => {
    switch (field) {
      case 'email':
        return loginEmailError(v.email);
      case 'password':
        return loginPasswordError(v.password);
      case 'phone':
        return smsPhoneError(v.phone, whatsappAvailable);
      case 'newPassword':
        return validateNewPassword(v.newPassword, v.confirm, { email: v.email }).password ?? null;
      case 'confirm':
        return validateNewPassword(v.newPassword, v.confirm, { email: v.email }).confirm ?? null;
    }
  };

  const changed = (field: Field, next: Partial<Values>) => {
    setChecks((c) => checkOnChange(c, field, { ...values, ...next }, rule));
    // R2 of FEAT-021: the general error goes as soon as a field changes.
    setError(null);
  };
  const left = (field: Field) => setChecks((c) => checkOnBlur(c, field, values, rule));

  /** SPEC-029-02 R4: true when every field of the step is right; else the first faulty one gets the focus. */
  function readyToSend(fields: readonly Field[]): boolean {
    const result = checkOnSubmit(checks, fields, values, rule);
    setChecks(result.checks);
    const first = result.problems[0];
    if (first === undefined) return true;
    refs[first].current?.focus();
    return false;
  }

  function go(next: Step, message: string | null = null) {
    setError(null);
    setNotice(message);
    setCode('');
    setChecks({});
    setNavigated(true);
    setStep(next);
  }

  /**
   * SPEC-046-02 R5 and « Erreurs »: back to the sign-in form — after « Annuler » with no
   * message, after an expired held session or a role that needs a new sign-in with its words.
   */
  const backToForm = useCallback((message: string | null) => {
    setNotice(null);
    setCode('');
    setChecks({});
    setStep({ kind: 'password' });
    setError(message);
  }, []);

  /** SPEC-046-02 R1: the refused session, held in memory only, for « Devenir livreur avec ce compte ». */
  const openBecome = useCallback(
    (signedIn: SignedIn) => {
      const held = holdSession(signedIn, createHeldClient, () =>
        backToForm(SESSION_EXPIRED_MESSAGE),
      );
      setError(null);
      setNotice(null);
      setCode('');
      setChecks({});
      setStep({ kind: 'become', held });
    },
    [backToForm],
  );
  const keeper = useMemo(
    () => courierSessionKeeper(signIn, { onDenied: openBecome }),
    [signIn, openBecome],
  );

  /** SPEC-024-04 R3, R4: true when the sending stops once to suggest a fixed address. */
  function stopForTypo(): boolean {
    const typo = emailTypoCheck(email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    return typo.suggestion !== null;
  }

  async function run(action: () => Promise<void>) {
    setError(null);
    setLoading(true);
    try {
      await action();
    } catch (err) {
      setError(accountErrorMessage(err, FALLBACK));
    } finally {
      setLoading(false);
    }
  }

  /** A courier goes home; an account without the role is already on « Devenir livreur » (`openBecome`). */
  function finish(outcome: 'signed_in' | 'denied') {
    if (outcome === 'signed_in') router.replace(HOME);
  }

  function login() {
    if (!readyToSend(['email', 'password'])) return;
    if (stopForTypo()) return;
    void run(async () => {
      const next = await teamPasswordLogin(
        api.auth,
        { email, password, deviceToken: await loadDeviceToken() },
        keeper,
      );
      if (next.kind === 'code') {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        go({ kind: 'code', challengeId: next.challengeId, destination: next.destination });
      } else {
        finish(next.kind);
      }
    });
  }

  function verify(challengeId: string, typed = code) {
    void run(async () => {
      finish(
        await teamVerifyCode(
          api.auth,
          { challengeId, code: typed, rememberDevice: remember },
          keeper,
        ),
      );
    });
  }

  function resendLoginCode(challengeId: string) {
    void run(async () => {
      await api.auth.sendLoginCode(challengeId, 'email');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setNotice('Un nouveau code vient de partir.');
    });
  }

  function askResetCode() {
    if (!readyToSend(['email'])) return;
    if (stopForTypo()) return;
    void run(async () => {
      await api.auth.forgotPassword(email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      go(
        { kind: 'reset' },
        'Si un compte DJAFAT utilise cette adresse, un code vient d’y être envoyé.',
      );
    });
  }

  function reset() {
    if (!readyToSend(['newPassword', 'confirm'])) return;
    void run(async () => {
      const result = await teamResetPassword(
        api.auth,
        { email, code, password: newPassword, confirm },
        keeper,
      );
      if (result.kind === 'invalid') {
        const refused: Partial<Record<Field, string>> = {};
        if (result.errors.password) refused.newPassword = result.errors.password;
        if (result.errors.confirm) refused.confirm = result.errors.confirm;
        setChecks((c) => withServerErrors(c, refused));
        return;
      }
      finish(result.kind);
    });
  }

  function chooseChannel(button: ChannelButton) {
    if (!button.enabled) return;
    go({ kind: button.id === 'sms' ? 'phone' : button.id });
  }

  /** The first code, or a new one from the code's step. */
  function askEmailCode() {
    if (!readyToSend(['email'])) return;
    if (stopForTypo()) return;
    void run(async () => {
      await api.auth.requestEmailCode(email);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      go(
        { kind: 'email-code' },
        'Si un compte DJAFAT utilise cette adresse, un code vient d’y être envoyé.',
      );
    });
  }

  function verifyEmailCode(typed = code) {
    void run(async () => {
      finish(await teamVerifyEmailCode(api.auth, { email, code: typed }, keeper));
    });
  }

  function requestSmsCode() {
    // FEAT-024 (SPEC-024-01 R8): no SMS to a foreign number or a fixed line — nothing is sent.
    if (!readyToSend(['phone'])) return;
    void run(async () => {
      await api.auth.requestPhoneLoginCode(phone);
      go({ kind: 'phone-code' });
    });
  }

  function verifyPhoneCode(typed = code) {
    void run(async () => {
      finish(await teamVerifyPhoneCode(api.auth, { channel: 'sms', phone, code: typed }, keeper));
    });
  }

  const subtitle =
    step.kind === 'code'
      ? `Code envoyé à ${step.destination}.`
      : step.kind === 'forgot'
        ? 'Recevez un code par e-mail pour choisir un nouveau mot de passe.'
        : step.kind === 'reset'
          ? `Saisissez le code reçu à ${email} et votre nouveau mot de passe.`
          : step.kind === 'email'
            ? 'Saisissez l’e-mail de votre compte : un code vous connectera sans mot de passe.'
            : step.kind === 'email-code'
              ? `Entrez le code à 6 chiffres envoyé à ${email} (valable 5 min).`
              : step.kind === 'phone-code'
                ? `Code envoyé au ${phone}.`
                : null;

  const back = (label = 'Retour', to: Step = { kind: 'password' }) => (
    <BigButton label={label} variant="ghost" onPress={() => go(to)} />
  );
  const codeBoxes = (onComplete?: (full: string) => void) => (
    <CodeBoxes
      value={code}
      onChange={(next) => {
        setCode(next);
        setError(null);
      }}
      {...(onComplete ? { onComplete } : {})}
    />
  );
  const emailInput = (
    <View style={authFields.field}>
      <Text style={authFields.label}>E-mail</Text>
      <TextInput
        ref={refs.email}
        style={[authFields.input, messageOf(checks, 'email') ? authFields.invalid : null]}
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setEmailHint(null);
          changed('email', { email: value });
        }}
        onBlur={() => left('email')}
        placeholder="vous@gmail.com"
        placeholderTextColor={tokens.color.text.muted}
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="E-mail"
        autoFocus={navigated}
      />
      <FieldMessage message={messageOf(checks, 'email')} />
      <EmailSuggestion
        suggestion={emailHint}
        onAccept={(address) => {
          setEmail(address);
          setEmailHint(null);
          changed('email', { email: address });
          refs.email.current?.focus();
        }}
      />
    </View>
  );

  /** SPEC-055-01 R6: the two passwords side by side, the rules under both; on a phone, under the first. */
  const beside = authLayout(width).pairs;
  const newRules = <PasswordRules rules={passwordChecklist(newPassword, { email })} />;

  return (
    <AuthFrame current="signin" later={step.kind !== 'password'}>
      {subtitle ? (
        <View style={styles.intro}>
          {step.kind in LOGIN_STEP_TITLES ? (
            <Text style={styles.title} accessibilityRole="header" aria-level={2}>
              {LOGIN_STEP_TITLES[step.kind as keyof typeof LOGIN_STEP_TITLES]}
            </Text>
          ) : null}
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      ) : null}
      <AuthNotice error={error} notice={notice} />

      <StepIn key={step.kind}>
        {step.kind === 'password' && (
          <View style={authFields.form}>
            {emailInput}
            <PasswordBox
              label="Mot de passe"
              inputRef={refs.password}
              error={messageOf(checks, 'password')}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                changed('password', { password: value });
              }}
              onBlur={() => left('password')}
              onSubmitEditing={login}
              textContentType="password"
              autoComplete="password"
              forgot={{ label: 'Mot de passe oublié ?', onPress: () => go({ kind: 'forgot' }) }}
            />
            <BigButton label="Se connecter" onPress={login} loading={loading} />
            {codeButtons.length > 0 && (
              <>
                <AuthSeparator>ou recevoir un code</AuthSeparator>
                <ChannelRow buttons={codeButtons} onSelect={chooseChannel} />
              </>
            )}
          </View>
        )}

        {step.kind === 'code' && (
          <View style={authFields.form}>
            {codeBoxes((full) => verify(step.challengeId, full))}
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Se souvenir de cet appareil (30 jours)</Text>
              <Switch
                value={remember}
                onValueChange={setRemember}
                accessibilityLabel="Se souvenir de cet appareil (30 jours)"
              />
            </View>
            <BigButton
              label="Vérifier"
              onPress={() => verify(step.challengeId)}
              loading={loading}
            />
            <BigButton
              label={cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
              variant="ghost"
              disabled={cooldown > 0 || loading}
              onPress={() => resendLoginCode(step.challengeId)}
            />
            {back()}
          </View>
        )}

        {step.kind === 'forgot' && (
          <View style={authFields.form}>
            {emailInput}
            <BigButton label="Recevoir un code" onPress={askResetCode} loading={loading} />
            {back()}
          </View>
        )}

        {step.kind === 'reset' && (
          <View style={authFields.form}>
            {codeBoxes()}
            <AuthPair>
              <View style={styles.password}>
                <PasswordBox
                  label="Nouveau mot de passe"
                  compact={beside}
                  inputRef={refs.newPassword}
                  error={messageOf(checks, 'newPassword')}
                  value={newPassword}
                  onChangeText={(value) => {
                    setNewPassword(value);
                    changed('newPassword', { newPassword: value });
                  }}
                  onBlur={() => left('newPassword')}
                  textContentType="newPassword"
                  autoComplete="password-new"
                />
                {beside ? null : newRules}
              </View>
              <PasswordBox
                label="Confirmer le mot de passe"
                compact={beside}
                inputRef={refs.confirm}
                error={messageOf(checks, 'confirm')}
                value={confirm}
                onChangeText={(value) => {
                  setConfirm(value);
                  changed('confirm', { confirm: value });
                }}
                onBlur={() => left('confirm')}
                textContentType="newPassword"
                autoComplete="password-new"
              />
            </AuthPair>
            {beside ? newRules : null}
            <BigButton label="Changer le mot de passe" onPress={reset} loading={loading} />
            <BigButton
              label={cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
              variant="ghost"
              disabled={cooldown > 0 || loading}
              onPress={askResetCode}
            />
            {back('Modifier l’adresse e-mail', { kind: 'forgot' })}
          </View>
        )}

        {step.kind === 'email' && (
          <View style={authFields.form}>
            {emailInput}
            <BigButton label="Recevoir un code" onPress={askEmailCode} loading={loading} />
            {back()}
          </View>
        )}

        {step.kind === 'email-code' && (
          <View style={authFields.form}>
            {codeBoxes((full) => verifyEmailCode(full))}
            <BigButton label="Vérifier" onPress={() => verifyEmailCode()} loading={loading} />
            <BigButton
              label={cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
              variant="ghost"
              disabled={cooldown > 0 || loading}
              onPress={askEmailCode}
            />
            {back('Modifier l’adresse e-mail', { kind: 'email' })}
          </View>
        )}

        {step.kind === 'phone' && (
          <View style={authFields.form}>
            <View style={authFields.field}>
              <Text style={authFields.label}>Numéro de téléphone</Text>
              <PhoneInput
                label="Numéro de téléphone"
                inputStyle={authFields.input}
                inputRef={refs.phone}
                error={messageOf(checks, 'phone') ?? null}
                value={phone}
                onChangeText={(value) => {
                  const next = groupPhoneInput(value);
                  setPhone(next);
                  changed('phone', { phone: next });
                }}
                onBlur={() => left('phone')}
                placeholder="66 12 34 56"
                autoFocus
              />
            </View>
            <BigButton label="Envoyer le code" onPress={requestSmsCode} loading={loading} />
            {back()}
          </View>
        )}

        {step.kind === 'phone-code' && (
          <View style={authFields.form}>
            {codeBoxes((full) => verifyPhoneCode(full))}
            <BigButton label="Vérifier" onPress={() => verifyPhoneCode()} loading={loading} />
            {back('Modifier le numéro', { kind: 'phone' })}
          </View>
        )}

        {step.kind === 'whatsapp' && (
          <WhatsappLogin
            onSignedIn={(answer) =>
              void run(async () => {
                // SPEC-023-07 R2 (FEAT-046): an account without the role goes to « Devenir livreur ».
                finish(await teamWhatsappSignIn(answer, keeper));
              })
            }
            onEmailLogin={() => go({ kind: 'password' })}
            onBack={() => go({ kind: 'password' })}
          />
        )}
        {step.kind === 'become' && (
          <BecomeCourier
            held={step.held}
            keeper={keeper}
            onComplete={() => router.replace('/onboarding')}
            onLeave={backToForm}
          />
        )}
      </StepIn>

      <HelpLine href={HELP_HREF} />
    </AuthFrame>
  );
}

const styles = StyleSheet.create({
  password: { gap: tokens.space['2'] },
  intro: { gap: tokens.space['1'], marginBottom: tokens.space['5'] },
  title: { fontSize: tokens.type.size.h2, fontWeight: '700', color: tokens.color.text.primary },
  subtitle: {
    fontSize: tokens.type.size.body,
    lineHeight: 24,
    color: tokens.color.text.secondary,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.space['3'],
  },
  switchLabel: { flex: 1, fontSize: tokens.type.size.body, color: tokens.color.text.primary },
});
