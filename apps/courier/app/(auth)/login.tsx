import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useRouter } from 'expo-router';
import {
  Image,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  RESEND_COOLDOWN_SECONDS,
  accountErrorMessage,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  emailTypoCheck,
  groupPhoneInput,
  loginEmailError,
  loginPasswordError,
  messageOf,
  passwordChecklist,
  phoneCodeButtons,
  smsPhoneError,
  teamPasswordLogin,
  teamResetPassword,
  teamVerifyCode,
  teamVerifyPhoneCode,
  teamWhatsappSignIn,
  validateNewPassword,
  withServerErrors,
  type ChannelButton,
  type FieldChecks,
  type SignedIn,
} from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import logo from '../../../../djafat/logo.png';
import { AuthSplit, WIDE } from '../../components/AuthFrame';
import { BecomeCourier } from '../../components/BecomeCourier';
import { Screen } from '../../components/Screen';
import { BigButton } from '../../components/BigButton';
import { CodeBoxes } from '../../components/CodeBoxes';
import { EmailSuggestion } from '../../components/EmailSuggestion';
import { FieldMessage, HelpLine, PasswordRules, StepIn } from '../../components/FormBits';
import { Icon } from '../../components/Icon';
import { PhoneInput } from '../../components/PhoneInput';
import { WhatsappLogin } from '../../components/WhatsappLogin';
import { HELP_HREF, api, createHeldClient } from '../../lib/api';
import { courierSessionKeeper, loadDeviceToken } from '../../lib/auth-storage';
import { useAuth } from '../../lib/auth-context';
import { SESSION_EXPIRED_MESSAGE } from '../../lib/become';
import { holdSession, type HeldSession } from '../../lib/held-session';

type Step =
  | { readonly kind: 'password' }
  | { readonly kind: 'code'; readonly challengeId: string; readonly destination: string }
  | { readonly kind: 'forgot' }
  | { readonly kind: 'reset' }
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
 * FEAT-029: the photo on a wide window and the help line (SPEC-029-01), the
 * messages shown when a field is left (SPEC-029-02), the code in six boxes, the
 * drawn eye and the new password's rules, the number grouped (SPEC-029-03), and
 * each step slides in (SPEC-029-04 R7).
 *
 * FEAT-046: « Pas encore de compte ? Devenir livreur » opens the app's own sign-up
 * (SPEC-046-01 R1), and an account without the courier role is no longer refused:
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
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [checks, setChecks] = useState<FieldChecks<Field>>({});
  const [phone, setPhone] = useState('');
  const [phoneButtons, setPhoneButtons] = useState<ChannelButton[]>([]);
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
        if (!cancelled) setPhoneButtons(phoneCodeButtons(res.methods));
      },
      () => {
        if (!cancelled) setPhoneButtons(phoneCodeButtons(null));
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

  const whatsappAvailable = phoneButtons.some((b) => b.id === 'whatsapp' && b.enabled);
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

  function choosePhone(button: ChannelButton) {
    if (!button.enabled) return;
    go(button.id === 'whatsapp' ? { kind: 'whatsapp' } : { kind: 'phone' });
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
          : step.kind === 'phone-code'
            ? `Code envoyé au ${phone}.`
            : step.kind === 'become'
              ? null
              : 'Connexion livreur.';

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
    <>
      <Text style={styles.label}>E-mail</Text>
      <TextInput
        ref={refs.email}
        style={[styles.input, messageOf(checks, 'email') ? styles.inputInvalid : null]}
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
        autoFocus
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
    </>
  );
  const eye = (visible: boolean, onToggle: () => void, name: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={visible ? `Masquer : ${name}` : `Afficher : ${name}`}
      hitSlop={8}
      onPress={onToggle}
      style={styles.eye}
    >
      <Icon name={visible ? 'eye-off' : 'eye'} color={tokens.color.text.brand} size={16} />
      <Text style={styles.toggle}>{visible ? 'Masquer' : 'Afficher'}</Text>
    </Pressable>
  );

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
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {notice && !error && (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      )}
      {error && (
        <View style={styles.errorBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <StepIn key={step.kind}>
        {step.kind === 'password' && (
          <View style={styles.form}>
            {emailInput}
            <View style={styles.labelRow}>
              <Text style={styles.label}>Mot de passe</Text>
              {eye(showPassword, () => setShowPassword((v) => !v), 'Mot de passe')}
            </View>
            <TextInput
              ref={refs.password}
              style={[styles.input, messageOf(checks, 'password') ? styles.inputInvalid : null]}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                changed('password', { password: value });
              }}
              onBlur={() => left('password')}
              secureTextEntry={!showPassword}
              textContentType="password"
              autoComplete="password"
              autoCapitalize="none"
              accessibilityLabel="Mot de passe"
            />
            <FieldMessage message={messageOf(checks, 'password')} />
            <BigButton label="Se connecter" onPress={login} loading={loading} />
            <BigButton
              label="Mot de passe oublié ?"
              variant="ghost"
              onPress={() => go({ kind: 'forgot' })}
            />
            {phoneButtons.length > 0 && (
              <View style={styles.phoneCodes}>
                <Text style={styles.divider}>ou recevoir un code par téléphone</Text>
                <View style={styles.channels}>
                  {phoneButtons.map((button) => (
                    <Pressable
                      key={button.id}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !button.enabled }}
                      accessibilityLabel={
                        button.note ? `${button.label}, ${button.note}` : button.label
                      }
                      disabled={!button.enabled}
                      onPress={() => choosePhone(button)}
                      style={[styles.channel, !button.enabled && styles.channelDisabled]}
                    >
                      <Text style={[styles.channelText, !button.enabled && styles.textDisabled]}>
                        {button.label}
                      </Text>
                      {button.note && (
                        <Text style={[styles.channelNote, styles.textDisabled]}>{button.note}</Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            {/* FEAT-046 (SPEC-046-01 R1): the app's own sign-up — no link to the site any more. */}
            <Link href="/signup" asChild>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Pas encore de compte ? Devenir livreur"
                style={styles.signup}
              >
                <Text style={styles.signupText}>
                  Pas encore de compte ? <Text style={styles.signupLink}>Devenir livreur</Text>
                </Text>
              </Pressable>
            </Link>
          </View>
        )}

        {step.kind === 'code' && (
          <View style={styles.form}>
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
          <View style={styles.form}>
            {emailInput}
            <BigButton label="Recevoir un code" onPress={askResetCode} loading={loading} />
            {back()}
          </View>
        )}

        {step.kind === 'reset' && (
          <View style={styles.form}>
            {codeBoxes()}
            <Text style={styles.label}>Nouveau mot de passe</Text>
            <TextInput
              ref={refs.newPassword}
              style={[styles.input, messageOf(checks, 'newPassword') ? styles.inputInvalid : null]}
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                changed('newPassword', { newPassword: value });
              }}
              onBlur={() => left('newPassword')}
              secureTextEntry
              textContentType="newPassword"
              autoComplete="password-new"
              autoCapitalize="none"
              accessibilityLabel="Nouveau mot de passe"
            />
            <FieldMessage message={messageOf(checks, 'newPassword')} />
            <PasswordRules rules={passwordChecklist(newPassword, { email })} />
            <Text style={styles.label}>Confirmer le mot de passe</Text>
            <TextInput
              ref={refs.confirm}
              style={[styles.input, messageOf(checks, 'confirm') ? styles.inputInvalid : null]}
              value={confirm}
              onChangeText={(value) => {
                setConfirm(value);
                changed('confirm', { confirm: value });
              }}
              onBlur={() => left('confirm')}
              secureTextEntry
              textContentType="newPassword"
              autoComplete="password-new"
              autoCapitalize="none"
              accessibilityLabel="Confirmer le mot de passe"
            />
            <FieldMessage message={messageOf(checks, 'confirm')} />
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

        {step.kind === 'phone' && (
          <View style={styles.form}>
            <Text style={styles.label}>Numéro de téléphone</Text>
            <PhoneInput
              label="Numéro de téléphone"
              inputStyle={styles.input}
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
            <BigButton label="Envoyer le code" onPress={requestSmsCode} loading={loading} />
            {back()}
          </View>
        )}

        {step.kind === 'phone-code' && (
          <View style={styles.form}>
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
    </>
  );

  // SPEC-029-01 R1: from 905 px (the web version on a computer), the photo, then the form; under,
  // the form alone — at most 440 px wide either way (FEAT-046-Q32). One tree at every width
  // (FEAT-046-Q36): « Devenir livreur avec ce compte » keeps its step when the window is resized.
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
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.space['3'],
  },
  switchLabel: { flex: 1, fontSize: tokens.type.size.body, color: tokens.color.text.primary },
  phoneCodes: { gap: tokens.space['2'] },
  divider: {
    textAlign: 'center',
    fontSize: tokens.type.size.caption,
    color: tokens.color.text.secondary,
  },
  channels: { flexDirection: 'row', gap: tokens.space['2'] },
  channel: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: tokens.space['2'],
    borderWidth: 2,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.bg.surface,
  },
  channelDisabled: { backgroundColor: tokens.color.bg.surfaceAlt },
  channelText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  channelNote: { fontSize: 11, fontWeight: '600' },
  textDisabled: { color: tokens.color.text.disabled },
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
  signup: { minHeight: 44, justifyContent: 'center', marginTop: tokens.space['2'] },
  signupText: {
    textAlign: 'center',
    fontSize: tokens.type.size.body,
    color: tokens.color.text.secondary,
  },
  signupLink: { color: tokens.color.text.brand, fontWeight: '700' },
});
