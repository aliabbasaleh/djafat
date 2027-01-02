'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  DIAL_CODE,
  LOGIN_STEP_TITLES,
  RESEND_COOLDOWN_SECONDS,
  SESSION_EXPIRED_MESSAGE,
  accountErrorMessage,
  channelButtons,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  codeFromInput,
  emailSuggestionText,
  emailTypoCheck,
  groupPhoneInput,
  holdSession,
  loginEmailError,
  loginPasswordError,
  messageOf,
  passwordChecklist,
  phoneFieldShowsDialCode,
  smsPhoneError,
  teamPasswordLogin,
  teamResetPassword,
  teamVerifyCode,
  teamVerifyEmailCode,
  teamVerifyPhoneCode,
  teamWhatsappSignIn,
  validateNewPassword,
  whatsappHelpHref,
  withServerErrors,
  type ChannelButton,
  type FieldChecks,
  type HeldSession,
  type TeamSessionKeeper,
} from '@djafat/sdk';
import { AuthSeparator, ChannelRow, Heading, Stack, StepIn, Text } from '@djafat/ui';
import {
  Alert,
  AuthScreen,
  Button,
  Checkbox,
  CodeInput,
  FieldSuggestion,
  Input,
  PasswordInput,
  PasswordPair,
} from '@/components/ui-client';
import { HelpLine } from '@/components/HelpLine';
import { logo } from '@/components/brand';
import { api, createHeldClient } from '@/lib/api';
import { restaurantSessionKeeper, getDeviceToken } from '@/lib/auth-storage';
import { HOME_PATH, LOGIN_PATH, SIGNUP_PATH } from '@/lib/signup';
import { BecomeRestaurant } from '@/components/BecomeRestaurant';
import { WhatsappLogin } from '@/components/WhatsappLogin';

type View =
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
  | { readonly kind: 'whatsapp' };

/** FEAT-029 (SPEC-029-02): the fields whose messages follow the shared rule. */
type Field = 'email' | 'password' | 'phone' | 'newPassword' | 'confirm';
interface Values {
  readonly email: string;
  readonly password: string;
  readonly phone: string;
  readonly newPassword: string;
  readonly confirm: string;
}

const FALLBACK = 'Connexion impossible pour le moment.';

/** FEAT-029 (SPEC-029-01 R4): the help line's WhatsApp link, DJAFAT's order number. */
const HELP_HREF = whatsappHelpHref(process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER']);

/** SPEC-029-03 R9: grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/**
 * Restaurant login (Bloc 10, docs/33 §login; FEAT-021, SPEC-021-03): e-mail and
 * password with the FEAT-020 rules — a code by e-mail on a browser this
 * console does not remember, « Mot de passe oublié ? » — and the phone code
 * only when the server offers SMS or WhatsApp (SPEC-021-02 R5). An account
 * holding neither `restaurant_owner` nor `restaurant_staff` is not let in and
 * nothing is stored: every `/restaurants/me` or `/orders` call would fail.
 * FEAT-048 (SPEC-048-02 R1): its session is held in memory while it signs up
 * its restaurant (`BecomeRestaurant`), in place of the refusal.
 *
 * FEAT-029: messages shown when a field is left (SPEC-029-02), the code in
 * six boxes and the new password's rules (SPEC-029-03), views that slide in.
 */
export default function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState<View>({ kind: 'password' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [checks, setChecks] = useState<FieldChecks<Field>>({});
  const [phone, setPhone] = useState('');
  /** The form on screen: the focus goes back to its field after a check (review FEAT-024 #1, #8). */
  const form = useRef<HTMLFormElement>(null);
  const [codeButtons, setCodeButtons] = useState<ChannelButton[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  /** SPEC-055-01 R8: nothing takes the focus on arrival (a phone's keyboard stays down), then each view's field. */
  const [navigated, setNavigated] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  /** SPEC-048-02 R1: the account that signed in without a restaurant, held in memory only. */
  const [held, setHeld] = useState<HeldSession | null>(null);

  /** SPEC-048-02 R5, R7: back to the empty form, with its words when the session was lost. */
  const leaveHeld = useCallback((message: string | null) => {
    setHeld(null);
    setNotice(message);
    setError(null);
    setLoading(false);
    setPassword('');
    setNewPassword('');
    setConfirm('');
    setCode('');
    setChecks({});
    setNavigated(true);
    setView({ kind: 'password' });
  }, []);

  /** Every way in goes through it: with a restaurant, the session is stored; without, held. */
  const keeper = useMemo<TeamSessionKeeper>(
    () => ({
      ...restaurantSessionKeeper,
      holdDenied: (signedIn) =>
        setHeld(holdSession(signedIn, createHeldClient, () => leaveHeld(SESSION_EXPIRED_MESSAGE))),
    }),
    [leaveHeld],
  );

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
  const errorOf = (field: Field) =>
    messageOf(checks, field) ? { error: messageOf(checks, field) } : {};

  /** SPEC-029-02 R4: true when every field of the screen is right; else the first faulty one gets the focus. */
  function readyToSend(fields: readonly Field[]): boolean {
    const result = checkOnSubmit(checks, fields, values, rule);
    setChecks(result.checks);
    if (result.problems.length === 0) return true;
    setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
    return false;
  }

  function go(next: View, message: string | null = null) {
    setError(null);
    setNotice(message);
    setCode('');
    setChecks({});
    setNavigated(true);
    setView(next);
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

  /** SPEC-024-04 R3, R4: true when the sending stops once to suggest a fixed address. */
  function stopForTypo(): boolean {
    const typo = emailTypoCheck(email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    return typo.suggestion !== null;
  }

  function typeEmail(value: string) {
    setEmail(value);
    setEmailHint(null);
    changed('email', { email: value });
  }

  const emailSuggestion = (
    <FieldSuggestion
      text={emailHint ? emailSuggestionText(emailHint) : null}
      actionLabel="Oui, corriger"
      onAction={() => {
        if (emailHint) typeEmail(emailHint);
        setEmailHint(null);
        setTimeout(
          () => form.current?.querySelector<HTMLElement>('input[type="email"]')?.focus(),
          0,
        );
      }}
    />
  );

  const emailField = (
    <Input
      label="E-mail"
      type="email"
      autoComplete="email"
      autoCapitalize="none"
      spellCheck={false}
      placeholder="vous@gmail.com"
      value={email}
      onChange={(e) => typeEmail(e.target.value)}
      onBlur={() => left('email')}
      {...errorOf('email')}
      required
      autoFocus={navigated}
    />
  );

  const codeField = (onComplete?: (full: string) => void) => (
    <CodeInput
      label="Code à 6 chiffres"
      value={code}
      onChange={(typed) => {
        setCode(codeFromInput(typed));
        setError(null);
      }}
      {...(onComplete ? { onComplete } : {})}
      describedBy="login-subtitle"
      autoFocus
    />
  );

  /** Without a restaurant (`denied`), `keeper` holds the session: `BecomeRestaurant` is on show. */
  function finish(outcome: 'signed_in' | 'denied') {
    if (outcome === 'signed_in') router.push(HOME_PATH);
  }

  function login() {
    if (!readyToSend(['email', 'password'])) return;
    if (stopForTypo()) return;
    void run(async () => {
      const step = await teamPasswordLogin(
        api.auth,
        { email, password, deviceToken: getDeviceToken() },
        keeper,
      );
      if (step.kind === 'code') {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        go({ kind: 'code', challengeId: step.challengeId, destination: step.destination });
      } else {
        finish(step.kind);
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
      const step = await teamResetPassword(
        api.auth,
        { email, code, password: newPassword, confirm },
        keeper,
      );
      if (step.kind === 'invalid') {
        const refused: Partial<Record<Field, string>> = {};
        if (step.errors.password) refused.newPassword = step.errors.password;
        if (step.errors.confirm) refused.confirm = step.errors.confirm;
        setChecks((c) => withServerErrors(c, refused));
        return;
      }
      finish(step.kind);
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
    view.kind === 'code'
      ? `Code envoyé à ${view.destination}.`
      : view.kind === 'forgot'
        ? 'Recevez un code par e-mail pour choisir un nouveau mot de passe.'
        : view.kind === 'reset'
          ? `Saisissez le code reçu à ${email} et votre nouveau mot de passe.`
          : view.kind === 'email'
            ? 'Saisissez l’e-mail de votre compte : un code vous connectera sans mot de passe.'
            : view.kind === 'email-code'
              ? `Entrez le code à 6 chiffres envoyé à ${email} (valable 5 min).`
              : view.kind === 'phone-code'
                ? `Entrez le code envoyé au ${phone}.`
                : null;

  return (
    <main>
      <AuthScreen
        logo={logo}
        portal="Restaurant"
        current="signin"
        switcher={{ signin: LOGIN_PATH, signup: SIGNUP_PATH }}
      >
        {held ? (
          <StepIn key="held" later>
            <BecomeRestaurant held={held} keeper={keeper} onLeave={leaveHeld} />
          </StepIn>
        ) : (
          <Stack gap="lg">
            {subtitle && (
              <Stack gap="xs">
                {view.kind in LOGIN_STEP_TITLES && (
                  <Heading level={2}>
                    {LOGIN_STEP_TITLES[view.kind as keyof typeof LOGIN_STEP_TITLES]}
                  </Heading>
                )}
                <Text tone="secondary">
                  <span id="login-subtitle">{subtitle}</span>
                </Text>
              </Stack>
            )}
            {notice && !error && <Alert tone="info">{notice}</Alert>}
            {error && <Alert tone="danger">{error}</Alert>}

            <StepIn key={view.kind} later={view.kind !== 'password'}>
              {view.kind === 'password' && (
                <Stack gap="md">
                  <form
                    ref={form}
                    noValidate
                    onSubmit={(e) => {
                      e.preventDefault();
                      login();
                    }}
                  >
                    <Stack gap="md">
                      <div>
                        {emailField}
                        {emailSuggestion}
                      </div>
                      <PasswordInput
                        label="Mot de passe"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          changed('password', { password: e.target.value });
                        }}
                        onBlur={() => left('password')}
                        {...errorOf('password')}
                        forgot={{
                          label: 'Mot de passe oublié ?',
                          onClick: () => go({ kind: 'forgot' }),
                        }}
                        required
                      />
                      <Button type="submit" loading={loading} fullWidth>
                        Se connecter
                      </Button>
                    </Stack>
                  </form>
                  {codeButtons.length > 0 && (
                    <>
                      <AuthSeparator>ou recevoir un code</AuthSeparator>
                      <ChannelRow
                        buttons={codeButtons}
                        label="Recevoir un code par"
                        onSelect={chooseChannel}
                      />
                    </>
                  )}
                </Stack>
              )}

              {view.kind === 'code' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    verify(view.challengeId);
                  }}
                >
                  <Stack gap="md">
                    {codeField((full) => verify(view.challengeId, full))}
                    <Checkbox
                      label="Se souvenir de cet appareil (30 jours)"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                    />
                    <Button type="submit" loading={loading} fullWidth>
                      Vérifier
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      disabled={cooldown > 0 || loading}
                      onClick={() => resendLoginCode(view.challengeId)}
                    >
                      {cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'password' })}
                    >
                      Retour
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'forgot' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    askResetCode();
                  }}
                >
                  <Stack gap="md">
                    <div>
                      {emailField}
                      {emailSuggestion}
                    </div>
                    <Button type="submit" loading={loading} fullWidth>
                      Recevoir un code
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'password' })}
                    >
                      Retour
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'reset' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    reset();
                  }}
                >
                  <Stack gap="md">
                    {codeField()}
                    <PasswordPair>
                      <PasswordInput
                        label="Nouveau mot de passe"
                        autoComplete="new-password"
                        value={newPassword}
                        {...errorOf('newPassword')}
                        checklist={passwordChecklist(newPassword, { email }).map((r) => ({
                          id: r.id,
                          label: r.label,
                          met: r.state === 'met',
                        }))}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          changed('newPassword', { newPassword: e.target.value });
                        }}
                        onBlur={() => left('newPassword')}
                        required
                      />
                      <PasswordInput
                        label="Confirmer le mot de passe"
                        autoComplete="new-password"
                        value={confirm}
                        {...errorOf('confirm')}
                        onChange={(e) => {
                          setConfirm(e.target.value);
                          changed('confirm', { confirm: e.target.value });
                        }}
                        onBlur={() => left('confirm')}
                        required
                      />
                    </PasswordPair>
                    <Button type="submit" loading={loading} fullWidth>
                      Changer le mot de passe
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      disabled={cooldown > 0 || loading}
                      onClick={askResetCode}
                    >
                      {cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'forgot' })}
                    >
                      Modifier l’adresse e-mail
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'email' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    askEmailCode();
                  }}
                >
                  <Stack gap="md">
                    <div>
                      {emailField}
                      {emailSuggestion}
                    </div>
                    <Button type="submit" loading={loading} fullWidth>
                      Recevoir un code
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'password' })}
                    >
                      Retour
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'email-code' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    verifyEmailCode();
                  }}
                >
                  <Stack gap="md">
                    {codeField((full) => verifyEmailCode(full))}
                    <Button type="submit" loading={loading} fullWidth>
                      Vérifier
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      disabled={cooldown > 0 || loading}
                      onClick={askEmailCode}
                    >
                      {cooldown > 0 ? `Renvoyer le code (dans ${cooldown} s)` : 'Renvoyer le code'}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'email' })}
                    >
                      Modifier l’adresse e-mail
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'phone' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    requestSmsCode();
                  }}
                >
                  <Stack gap="md">
                    <Input
                      label="Numéro de téléphone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="66 12 34 56"
                      {...(phoneFieldShowsDialCode(phone) ? { leadingText: DIAL_CODE } : {})}
                      {...errorOf('phone')}
                      value={phone}
                      onChange={(e) => {
                        const next = typedPhone(e);
                        setPhone(next);
                        changed('phone', { phone: next });
                      }}
                      onBlur={() => left('phone')}
                      required
                      autoFocus
                    />
                    <Button type="submit" loading={loading} fullWidth>
                      Envoyer le code
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'password' })}
                    >
                      Retour
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'phone-code' && (
                <form
                  ref={form}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    verifyPhoneCode();
                  }}
                >
                  <Stack gap="md">
                    {codeField((full) => verifyPhoneCode(full))}
                    <Button type="submit" loading={loading} fullWidth>
                      Vérifier
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      fullWidth
                      onClick={() => go({ kind: 'phone' })}
                    >
                      Modifier le numéro
                    </Button>
                  </Stack>
                </form>
              )}

              {view.kind === 'whatsapp' && (
                <WhatsappLogin
                  onSignedIn={(answer) =>
                    void run(async () => {
                      finish(await teamWhatsappSignIn(answer, keeper));
                    })
                  }
                  onEmailLogin={() => go({ kind: 'password' })}
                  onBack={() => go({ kind: 'password' })}
                />
              )}
            </StepIn>
          </Stack>
        )}
        <HelpLine href={HELP_HREF} />
      </AuthScreen>
    </main>
  );
}
