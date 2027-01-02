'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import type { CodeChannel, CodeChannelId, SignedIn } from '@djafat/sdk';
import { AuthSeparator, ChannelRow, Heading, Stack, StepIn, Text } from '@djafat/ui';
import { Alert, Button, FieldSuggestion, Input, PasswordPair } from '@/components/ui-client';
import { api } from '@/lib/api';
import { getDeviceToken } from '@/lib/auth-storage';
import {
  DIAL_CODE,
  LOGIN_STEP_TITLES,
  accountErrorMessage,
  channelButtons,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  emailSuggestionText,
  emailTypoCheck,
  fieldErrorsFromApi,
  groupPhoneInput,
  loginEmailError,
  loginPasswordError,
  maskEmail,
  messageOf,
  passwordChecklist,
  phoneFieldShowsDialCode,
  smsPhoneError,
  validateNewPassword,
  withServerErrors,
  type ChannelButton,
  type FieldChecks,
} from '@/lib/account';
import { focusField, focusFirstInvalid } from './focus';
import { CodeStep } from './CodeStep';
import { PasswordField } from './PasswordField';
import { WhatsappStep } from './WhatsappStep';
import styles from './account.module.css';

export type AuthMethods = ReadonlyArray<{ id: string; available: boolean }> | null;

type View =
  | { readonly kind: 'password' }
  | {
      readonly kind: 'device';
      readonly challengeId: string;
      readonly channels: readonly CodeChannel[];
      readonly channel: CodeChannelId;
    }
  | { readonly kind: 'email-code'; readonly sent: boolean }
  | { readonly kind: 'phone-code'; readonly sent: boolean }
  /** FEAT-023: the code to SEND on WhatsApp (FEAT-023-VIS02). */
  | { readonly kind: 'whatsapp' }
  | { readonly kind: 'forgot'; readonly sent: boolean };

/** FEAT-029 (SPEC-029-02): the fields whose messages follow the shared rule. */
type LoginField = 'email' | 'password' | 'phone' | 'newPassword' | 'confirm';
interface LoginValues {
  readonly email: string;
  readonly password: string;
  readonly phone: string;
  readonly newPassword: string;
  readonly confirm: string;
}

interface LoginPanelProps {
  readonly methods: AuthMethods;
  readonly onSignedIn: (result: SignedIn) => void;
  /** FEAT-023 (SPEC-023-05 R4): « Créer un compte » with the number that wrote on WhatsApp. */
  readonly onCreateAccount?: (phone: string) => void;
}

/** What the server's code validity is by default (`otp_ttl_seconds`), as FEAT-020-VIS03 shows it. */
const VALIDITY = 'valable 5 min';

/** SPEC-029-03 R9: grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/**
 * « Se connecter » (FEAT-020, SPEC-020-07 R1-R2, SPEC-020-10): e-mail and
 * password, the code of a new device, « Mot de passe oublié ? », and a code
 * alone by e-mail, WhatsApp or SMS — the last two only when the server offers
 * them (« Bientôt disponible » otherwise). By WhatsApp the customer SENDS the
 * code shown on screen (FEAT-023, SPEC-023-05).
 *
 * FEAT-029: messages show when a field is left and go as soon as it is fixed
 * (SPEC-029-02), the code in six boxes, the new password's rules, the number
 * grouped while typed (SPEC-029-03), and each view slides in (SPEC-029-04 R7).
 */
export function LoginPanel({ methods, onSignedIn, onCreateAccount }: LoginPanelProps) {
  const [view, setView] = useState<View>({ kind: 'password' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [remember, setRemember] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [checks, setChecks] = useState<FieldChecks<LoginField>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Review FEAT-020 #12: after a change of view, its first field takes the focus (not on first load). */
  const [navigated, setNavigated] = useState(false);

  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  /** The form on screen: the focus goes back to its field after a check (review FEAT-024 #1). */
  const form = useRef<HTMLFormElement>(null);

  const whatsappAvailable = Boolean(methods?.find((m) => m.id === 'whatsapp')?.available);
  const values: LoginValues = { email, password, phone, newPassword, confirm };

  /** Each field's rule — the words stay those of `@djafat/sdk` (SPEC-029-02 R6, R8). */
  const rule = (field: LoginField, v: LoginValues): string | null => {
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

  const changed = (field: LoginField, next: Partial<LoginValues>) =>
    setChecks((c) => checkOnChange(c, field, { ...values, ...next }, rule));
  const left = (field: LoginField) => setChecks((c) => checkOnBlur(c, field, values, rule));

  /** SPEC-029-02 R4: true when every field of the screen is right; else the first faulty one gets the focus. */
  function readyToSend(fields: readonly LoginField[]): boolean {
    const result = checkOnSubmit(checks, fields, values, rule);
    setChecks(result.checks);
    if (result.problems.length === 0) return true;
    focusFirstInvalid(form.current);
    return false;
  }

  /** SPEC-024-04 R3, R4: true when the sending stops once to suggest a fixed address. */
  function stopForTypo(): boolean {
    const typo = emailTypoCheck(email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    return typo.suggestion !== null;
  }

  const typeEmail = (value: string) => {
    setEmail(value);
    setEmailHint(null);
    changed('email', { email: value });
  };

  const emailSuggestion = (
    <FieldSuggestion
      text={emailHint ? emailSuggestionText(emailHint) : null}
      actionLabel="Oui, corriger"
      onAction={() => {
        if (emailHint) {
          setEmail(emailHint);
          changed('email', { email: emailHint });
        }
        setEmailHint(null);
        focusField(form.current, 'input[type="email"]');
      }}
    />
  );

  const emailField = (
    <Input
      autoFocus={navigated}
      label="E-mail"
      type="email"
      autoComplete="email"
      autoCapitalize="none"
      spellCheck={false}
      placeholder="vous@gmail.com"
      value={email}
      onChange={(e) => typeEmail(e.target.value)}
      onBlur={() => left('email')}
      {...(messageOf(checks, 'email') ? { error: messageOf(checks, 'email') } : {})}
      required
    />
  );

  function go(next: View) {
    setError(null);
    setChecks({});
    setView(next);
    setNavigated(true);
  }

  /** Runs one server call with the busy flag and the error message of its real cause. */
  async function run(fallback: string, action: () => Promise<void>) {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(accountErrorMessage(err, fallback));
    } finally {
      setBusy(false);
    }
  }

  const login = () =>
    run('Connexion impossible pour le moment.', async () => {
      const result = await api.auth.passwordLogin({
        email,
        password,
        deviceToken: getDeviceToken(),
      });
      if (result.status === 'signed_in') {
        onSignedIn(result);
        return;
      }
      go({
        kind: 'device',
        challengeId: result.challengeId,
        channels: result.channels,
        channel: 'email',
      });
    });

  function chooseCodeChannel(button: ChannelButton) {
    if (button.id === 'email') go({ kind: 'email-code', sent: false });
    else if (button.id === 'whatsapp') go({ kind: 'whatsapp' });
    else go({ kind: 'phone-code', sent: false });
  }

  const stepKey = view.kind + ('sent' in view && view.sent ? '-sent' : '');
  return (
    <StepIn key={stepKey} later={view.kind !== 'password'}>
      {screen()}
    </StepIn>
  );

  function screen() {
    // ── a new device: the code of the password login ──────────────────────
    if (view.kind === 'device') {
      // FEAT-023 (SPEC-023-05 R6): by WhatsApp the customer sends a code for this login.
      if (view.channel === 'whatsapp') {
        return (
          <WhatsappStep
            purpose="login"
            start={() => api.auth.startWhatsapp({ challengeId: view.challengeId })}
            remember={{ checked: remember, onChange: setRemember }}
            onSignedIn={onSignedIn}
            backLabel="Recevoir le code par e-mail"
            onBack={() => setView({ ...view, channel: 'email' })}
          />
        );
      }
      const channel = view.channel;
      const current = view.channels.find((c) => c.id === channel);
      const usable = channelButtons(view.channels);
      const several = usable.filter((b) => b.enabled).length > 1;
      return (
        <CodeStep
          title={channel === 'email' ? LOGIN_STEP_TITLES.code : 'Nouvel appareil'}
          intro={`Nouvel appareil : entrez le code à 6 chiffres envoyé à ${current?.destination ?? 'votre adresse'} (${VALIDITY}).`}
          busy={busy}
          error={error}
          remember={{ checked: remember, onChange: setRemember }}
          before={
            several ? (
              <ChannelRow
                buttons={usable}
                label="Recevoir le code par"
                selected={channel}
                onSelect={(b) => {
                  const next = b.id;
                  if (next === 'whatsapp') {
                    setView({ ...view, channel: 'whatsapp' });
                    return;
                  }
                  void run("Impossible d'envoyer le code.", async () => {
                    await api.auth.sendLoginCode(view.challengeId, next);
                    setView({ ...view, channel: next });
                  });
                }}
              />
            ) : null
          }
          onSubmit={(code) =>
            void run('Code invalide ou expiré.', async () => {
              onSignedIn(
                await api.auth.verifyLoginCode({
                  challengeId: view.challengeId,
                  channel,
                  code,
                  rememberDevice: remember,
                }),
              );
            })
          }
          onResend={() =>
            run("Impossible d'envoyer le code.", async () => {
              await api.auth.sendLoginCode(view.challengeId, channel);
            })
          }
          onBack={() => go({ kind: 'password' })}
        />
      );
    }

    // ── a code to send on WhatsApp (FEAT-023, SPEC-023-05) ─────────────────
    if (view.kind === 'whatsapp') {
      return (
        <WhatsappStep
          purpose="login"
          start={() => api.auth.startWhatsapp()}
          onSignedIn={onSignedIn}
          {...(onCreateAccount ? { onCreateAccount } : {})}
          onEmailLogin={() => go({ kind: 'password' })}
          onBack={() => go({ kind: 'password' })}
        />
      );
    }

    // ── a code alone, by e-mail ───────────────────────────────────────────
    if (view.kind === 'email-code' && view.sent) {
      return (
        <CodeStep
          title={LOGIN_STEP_TITLES['email-code']}
          intro={`Entrez le code à 6 chiffres envoyé à ${maskEmail(email)} (${VALIDITY}).`}
          busy={busy}
          error={error}
          onSubmit={(code) =>
            void run('Code invalide ou expiré.', async () => {
              onSignedIn(await api.auth.verifyEmailCode(email, code));
            })
          }
          onResend={() =>
            run("Impossible d'envoyer le code.", async () => {
              await api.auth.requestEmailCode(email);
            })
          }
          backLabel="Modifier l’adresse e-mail"
          onBack={() => go({ kind: 'email-code', sent: false })}
        />
      );
    }

    // ── a code alone, by SMS (FEAT-006) ───────────────────────────────────
    if (view.kind === 'phone-code' && view.sent) {
      return (
        <CodeStep
          title={LOGIN_STEP_TITLES['phone-code']}
          intro={`Entrez le code à 6 chiffres envoyé au ${phone} (${VALIDITY}).`}
          busy={busy}
          error={error}
          onSubmit={(code) =>
            void run('Code invalide ou expiré.', async () => {
              onSignedIn(
                await api.http.post<SignedIn>('/auth/otp/verify', {
                  body: { phone, code, purpose: 'login' },
                }),
              );
            })
          }
          onResend={() =>
            run("Impossible d'envoyer le code.", async () => {
              await api.http.post('/auth/otp/request', { body: { phone, purpose: 'login' } });
            })
          }
          backLabel="Modifier le numéro"
          onBack={() => go({ kind: 'phone-code', sent: false })}
        />
      );
    }

    // ── « Mot de passe oublié ? » : the code and the new password ──────────
    if (view.kind === 'forgot' && view.sent) {
      return (
        <CodeStep
          title={LOGIN_STEP_TITLES.reset}
          intro={`Entrez le code à 6 chiffres envoyé à ${maskEmail(email)} (${VALIDITY}), puis choisissez un nouveau mot de passe.`}
          busy={busy}
          error={error}
          submitLabel="Changer le mot de passe"
          autoSubmit={false}
          onSubmit={(code) => {
            if (!readyToSend(['newPassword', 'confirm'])) return;
            void (async () => {
              setError(null);
              setBusy(true);
              try {
                onSignedIn(await api.auth.resetPassword({ email, code, password: newPassword }));
              } catch (err) {
                const mapped = fieldErrorsFromApi(
                  err,
                  ['password'] as const,
                  'Code invalide ou expiré.',
                );
                const refused = mapped.fields.password;
                if (refused) setChecks((c) => withServerErrors(c, { newPassword: refused }));
                setError(mapped.general);
              } finally {
                setBusy(false);
              }
            })();
          }}
          onResend={() =>
            run("Impossible d'envoyer le code.", async () => {
              await api.auth.forgotPassword(email);
            })
          }
          backLabel="Modifier l’adresse e-mail"
          onBack={() => go({ kind: 'forgot', sent: false })}
        >
          <PasswordPair>
            <PasswordField
              label="Nouveau mot de passe"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                changed('newPassword', { newPassword: e.target.value });
              }}
              onBlur={() => left('newPassword')}
              error={messageOf(checks, 'newPassword')}
              checklist={passwordChecklist(newPassword, { email }).map((r) => ({
                id: r.id,
                label: r.label,
                met: r.state === 'met',
              }))}
              required
            />
            <PasswordField
              label="Confirmer le mot de passe"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                changed('confirm', { confirm: e.target.value });
              }}
              onBlur={() => left('confirm')}
              error={messageOf(checks, 'confirm')}
              required
            />
          </PasswordPair>
        </CodeStep>
      );
    }

    // ── first screens: e-mail for a code, phone for a code, forgotten password ──
    if (view.kind === 'email-code' || view.kind === 'forgot') {
      const forgot = view.kind === 'forgot';
      return (
        <form
          ref={form}
          className={styles['panel']}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!readyToSend(['email'])) return;
            if (stopForTypo()) return;
            void run("Impossible d'envoyer le code. Vérifiez l'adresse e-mail.", async () => {
              if (forgot) await api.auth.forgotPassword(email);
              else await api.auth.requestEmailCode(email);
              setView({ ...view, sent: true });
            });
          }}
        >
          <Stack gap="xs">
            <Heading level={2}>
              {forgot ? LOGIN_STEP_TITLES.forgot : LOGIN_STEP_TITLES.email}
            </Heading>
            <Text tone="secondary">
              {forgot
                ? 'Saisissez votre e-mail : un code vous permettra de choisir un nouveau mot de passe.'
                : 'Saisissez l’e-mail de votre compte : un code vous connectera sans mot de passe.'}
            </Text>
          </Stack>
          {error && <Alert tone="danger">{error}</Alert>}
          <div>
            {emailField}
            {emailSuggestion}
          </div>
          <Button type="submit" loading={busy} fullWidth>
            Recevoir un code
          </Button>
          <Button type="button" variant="ghost" fullWidth onClick={() => go({ kind: 'password' })}>
            Retour
          </Button>
        </form>
      );
    }

    if (view.kind === 'phone-code') {
      return (
        <form
          ref={form}
          className={styles['panel']}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            // SPEC-024-01 R8: no SMS to a foreign number or a fixed line — nothing is sent.
            if (!readyToSend(['phone'])) return;
            void run(
              "Impossible d'envoyer le code. Vérifiez le numéro (ex. 66 12 34 56).",
              async () => {
                await api.http.post('/auth/otp/request', { body: { phone, purpose: 'login' } });
                setView({ ...view, sent: true });
              },
            );
          }}
        >
          <Stack gap="xs">
            <Heading level={2}>{LOGIN_STEP_TITLES.phone}</Heading>
            <Text tone="secondary">Recevez un code de connexion par SMS.</Text>
          </Stack>
          {error && <Alert tone="danger">{error}</Alert>}
          <Input
            autoFocus={navigated}
            label="Numéro de téléphone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="66 12 34 56"
            {...(phoneFieldShowsDialCode(phone) ? { leadingText: DIAL_CODE } : {})}
            {...(messageOf(checks, 'phone') ? { error: messageOf(checks, 'phone') } : {})}
            value={phone}
            onChange={(e) => {
              const next = typedPhone(e);
              setPhone(next);
              changed('phone', { phone: next });
            }}
            onBlur={() => left('phone')}
            required
          />
          <Button type="submit" loading={busy} fullWidth>
            Envoyer le code
          </Button>
          <Button type="button" variant="ghost" fullWidth onClick={() => go({ kind: 'password' })}>
            Retour
          </Button>
        </form>
      );
    }

    // ── e-mail and password (FEAT-020-VIS01) ──────────────────────────────
    return (
      <form
        ref={form}
        className={styles['panel']}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!readyToSend(['email', 'password'])) return;
          if (stopForTypo()) return;
          void login();
        }}
      >
        {error && <Alert tone="danger">{error}</Alert>}
        <div>
          {emailField}
          {emailSuggestion}
        </div>
        <PasswordField
          label="Mot de passe"
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            changed('password', { password: e.target.value });
          }}
          onBlur={() => left('password')}
          error={messageOf(checks, 'password')}
          forgot={{
            label: 'Mot de passe oublié ?',
            onClick: () => go({ kind: 'forgot', sent: false }),
          }}
          required
        />
        <Button type="submit" loading={busy} fullWidth>
          Se connecter
        </Button>
        <AuthSeparator>ou recevoir un code</AuthSeparator>
        <ChannelRow
          buttons={channelButtons(methods)}
          label="Recevoir un code par"
          onSelect={chooseCodeChannel}
        />
      </form>
    );
  }
}
