'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DIAL_CODE,
  RESEND_COOLDOWN_SECONDS,
  SUMMARY_MIN_FIELDS,
  accountErrorMessage,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  codeCheckError,
  codeFromInput,
  emailSuggestionFor,
  emailSuggestionText,
  emailTypoCheck,
  groupPhoneInput,
  messageOf,
  passwordChecklist,
  phoneFieldShowsDialCode,
  problemsTitle,
  validateRegisterForm,
  withServerErrors,
  type FieldChecks,
  type RegisterField,
  type RegisterFormValues,
} from '@djafat/sdk';
import {
  AuthBrand,
  AuthScreen,
  Heading,
  Stack,
  StepIn,
  SuccessCheck,
  Text,
  authCardClassName,
  cx,
} from '@djafat/ui';
import {
  Alert,
  Button,
  CodeInput,
  ErrorSummary,
  FieldSuggestion,
  Input,
  PasswordInput,
} from '@/components/ui-client';
import { connexionPhoto, logo } from '@/components/brand';
import { api } from '@/lib/api';
import { setDeviceToken } from '@/lib/auth-storage';
import {
  LOGIN_PATH,
  SIGNUP_FIELDS,
  SIGNUP_TEXTS,
  codeIntro,
  createdParts,
  finishSignup,
  signupRefusal,
  signupRequest,
} from '@/lib/signup';
import styles from './page.module.css';

type Step =
  | { readonly kind: 'form' }
  | { readonly kind: 'code'; readonly registrationId: string; readonly email: string }
  | { readonly kind: 'created'; readonly phone: string };

/**
 * What takes the focus once the screen on show has mounted (WCAG 2.4.3): the step's title, the
 * first field refused, the address (« Modifier l'adresse e-mail »), the code boxes after a wrong code.
 */
type FocusTarget = 'title' | 'refused' | 'email' | 'code';

const EMPTY: RegisterFormValues = { fullName: '', phone: '', email: '', password: '', confirm: '' };
const CODE_INTRO_ID = 'signup-code-intro';

/** SPEC-029-03 R9: grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/**
 * « Créer un compte » in the admin console (FEAT-047, SPEC-047-01, F-88): the
 * site's customer form and rules (`validateRegisterForm`), then the code by
 * e-mail. The right code makes an ordinary DJAFAT account; the console closes
 * the session the server opened and keeps nothing but the device token, then
 * says what comes next: an administrator gives the account its role. A visitor's
 * page: a console session already kept in this browser is neither used nor
 * closed (R9). No other portal is named (R10).
 */
export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: 'form' });
  const [values, setValues] = useState<RegisterFormValues>(EMPTY);
  const [checks, setChecks] = useState<FieldChecks<RegisterField>>({});
  /** SPEC-029-02 R5: the list at the top, after a refused sending. */
  const [summaryOn, setSummaryOn] = useState(false);
  const [general, setGeneral] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  /** SPEC-024-04: the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [focusNext, setFocusNext] = useState<{ readonly target: FocusTarget } | null>(null);
  /** R4, SC06: one request at a time — a second click before the answer sends nothing. */
  const sending = useRef(false);
  /** SPEC-029-02 R7: a field the server refused keeps its message until it changes. */
  const refused = useRef(new Set<RegisterField>());
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focusNext) return;
    const root = card.current;
    if (focusNext.target === 'title') title.current?.focus();
    else if (focusNext.target === 'refused') {
      root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    } else if (focusNext.target === 'email') {
      root?.querySelector<HTMLElement>('[data-field="email"]')?.focus();
    } else root?.querySelector<HTMLElement>('input[autocomplete="one-time-code"]')?.focus();
  }, [focusNext]);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  /** Each field's rule — the words stay those of `@djafat/sdk` (SPEC-029-02 R6). */
  const rule = (field: RegisterField, v: RegisterFormValues): string | null =>
    validateRegisterForm(v)[field] ?? null;

  const message = (field: RegisterField) => messageOf(checks, field);
  const errorProp = (field: RegisterField) => (message(field) ? { error: message(field) } : {});
  const left = (field: RegisterField) => {
    if (!refused.current.has(field)) setChecks((c) => checkOnBlur(c, field, values, rule));
  };
  const set = (field: RegisterField) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = field === 'phone' ? typedPhone(e) : e.target.value;
    const next: RegisterFormValues = { ...values, [field]: value };
    setValues(next);
    refused.current.delete(field);
    setChecks((c) => checkOnChange(c, field, next, rule));
    if (field === 'email') setEmailHint(null);
  };

  /** SPEC-024-04 R3, R4: a mistyped address of a known provider stops the sending once. */
  function stopForTypo(): boolean {
    const typo = emailTypoCheck(values.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    return typo.suggestion !== null;
  }

  async function submit() {
    if (sending.current) return;
    setGeneral(null);
    // A new sending checks every field again: the server's last refusal no longer stands.
    refused.current.clear();
    const result = checkOnSubmit(checks, SIGNUP_FIELDS, values, rule);
    setChecks(result.checks);
    if (result.problems.length > 0) {
      setSummaryOn(true);
      if (result.problems.includes('email')) setEmailHint(emailSuggestionFor(values.email));
      setFocusNext({ target: 'refused' });
      return;
    }
    setSummaryOn(false);
    if (stopForTypo()) return;
    sending.current = true;
    setBusy(true);
    try {
      const { registrationId } = await api.auth.register(signupRequest(values));
      setCode('');
      setCodeError(null);
      setNotice(null);
      setWait(RESEND_COOLDOWN_SECONDS);
      setStep({ kind: 'code', registrationId, email: values.email.trim().toLowerCase() });
    } catch (err) {
      // R5: each refusal at its place, nothing typed lost.
      const refusal = signupRefusal(err);
      refused.current = new Set(Object.keys(refusal.fields) as RegisterField[]);
      setChecks((c) => withServerErrors(c, refusal.fields));
      setGeneral(refusal.general);
      setFocusNext({ target: 'refused' });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  async function verify(registrationId: string, typed: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setGeneral(null);
    setNotice(null);
    setCodeError(null);
    try {
      const signedIn = await api.auth.verifyRegistration(registrationId, typed);
      // R7: the new session closed with its own token; only the device token is kept.
      const { phone } = await finishSignup(signedIn, {
        closeSession: (token) => api.auth.closeSession(token),
        setDeviceToken,
      });
      setStep({ kind: 'created', phone });
      setFocusNext({ target: 'title' });
    } catch (err) {
      // R6: the code's own refusals under the boxes; the network or the server at the top.
      const problem = codeCheckError(err);
      setCodeError(problem.underCode);
      setGeneral(problem.general);
      if (problem.underCode) {
        setCode('');
        setFocusNext({ target: 'code' });
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  async function resend(registrationId: string) {
    if (wait > 0 || sending.current) return;
    setGeneral(null);
    setNotice(null);
    try {
      await api.auth.resendRegistration(registrationId);
      setWait(RESEND_COOLDOWN_SECONDS);
      setNotice(SIGNUP_TEXTS.resent);
    } catch (err) {
      setGeneral(accountErrorMessage(err, SIGNUP_TEXTS.codeFailed));
    }
  }

  /** R6: back to the form, everything typed kept, the focus on the address. */
  function changeEmail() {
    setStep({ kind: 'form' });
    setGeneral(null);
    setNotice(null);
    setCodeError(null);
    setCode('');
    setFocusNext({ target: 'email' });
  }

  const problems = SIGNUP_FIELDS.filter((f) => message(f));
  const showSummary =
    summaryOn && SIGNUP_FIELDS.length >= SUMMARY_MIN_FIELDS && problems.length > 0;
  const focusField = (selector: string) =>
    card.current?.querySelector<HTMLElement>(selector)?.focus();

  const formStep = (
    <Stack gap="md">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Stack gap="md">
          <Stack gap="xs">
            <div ref={title} tabIndex={-1} className={cx(styles['focusTarget'])}>
              <Heading level={2}>{SIGNUP_TEXTS.title}</Heading>
            </div>
            <Text tone="secondary">{SIGNUP_TEXTS.intro}</Text>
          </Stack>
          {general && <Alert tone="danger">{general}</Alert>}
          {showSummary && (
            <ErrorSummary
              title={problemsTitle(problems.length)}
              items={problems.map((f) => ({
                key: f,
                message: message(f) ?? '',
                onSelect: () => focusField(`[data-field="${f}"]`),
              }))}
            />
          )}
          <Input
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
          <Input
            label="E-mail"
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
                const next = { ...values, email: emailHint };
                setValues(next);
                setChecks((c) => checkOnChange(c, 'email', next, rule));
              }
              setEmailHint(null);
              focusField('[data-field="email"]');
            }}
          />
          <PasswordInput
            label="Mot de passe (8 caractères minimum)"
            autoComplete="new-password"
            value={values.password}
            onChange={set('password')}
            onBlur={() => left('password')}
            data-field="password"
            {...errorProp('password')}
            checklist={passwordChecklist(values.password, {
              email: values.email.trim().toLowerCase(),
              phone: values.phone,
              fullName: values.fullName,
            }).map((r) => ({ id: r.id, label: r.label, met: r.state === 'met' }))}
            required
          />
          <PasswordInput
            label="Confirmer le mot de passe"
            autoComplete="new-password"
            value={values.confirm}
            onChange={set('confirm')}
            onBlur={() => left('confirm')}
            data-field="confirm"
            {...errorProp('confirm')}
            required
          />
          <Button type="submit" loading={busy} fullWidth>
            {SIGNUP_TEXTS.submit}
          </Button>
          <p className={cx(styles['hint'])}>{SIGNUP_TEXTS.hint}</p>
        </Stack>
      </form>
      {/* R1: back to the sign-in — no other portal named (R10). */}
      <p className={cx(styles['switch'])}>
        {SIGNUP_TEXTS.haveAccount} <Link href={LOGIN_PATH}>{SIGNUP_TEXTS.signIn}</Link>
      </p>
    </Stack>
  );

  const codeStep = (current: Extract<Step, { kind: 'code' }>) => (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        // A code sent at its sixth digit is not sent again by Enter while it is checked.
        void verify(current.registrationId, code);
      }}
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Heading level={2}>{SIGNUP_TEXTS.codeTitle}</Heading>
          <Text tone="secondary">
            <span id={CODE_INTRO_ID}>{codeIntro(current.email)}</span>
          </Text>
        </Stack>
        {notice && !general && <Alert tone="info">{notice}</Alert>}
        {general && <Alert tone="danger">{general}</Alert>}
        <CodeInput
          label="Code à 6 chiffres"
          value={code}
          onChange={(typed) => {
            setCode(codeFromInput(typed));
            setCodeError(null);
          }}
          onComplete={(full) => void verify(current.registrationId, full)}
          error={codeError ?? undefined}
          describedBy={CODE_INTRO_ID}
          autoFocus
        />
        <Button type="submit" loading={busy} fullWidth>
          {SIGNUP_TEXTS.verify}
        </Button>
        <Button
          type="button"
          variant="ghost"
          fullWidth
          disabled={wait > 0 || busy}
          onClick={() => void resend(current.registrationId)}
        >
          {wait > 0 ? SIGNUP_TEXTS.resendIn(wait) : SIGNUP_TEXTS.resend}
        </Button>
        <Button type="button" variant="ghost" fullWidth onClick={changeEmail}>
          {SIGNUP_TEXTS.changeEmail}
        </Button>
      </Stack>
    </form>
  );

  const createdStep = (phone: string) => {
    const created = createdParts(phone);
    return (
      <Stack gap="md">
        <div ref={title} tabIndex={-1} className={cx(styles['focusTarget'])}>
          <SuccessCheck text={SIGNUP_TEXTS.created} />
        </div>
        <Text tone="secondary">
          {created.before}
          <span className={cx(styles['whole'])}>{created.number}</span>
          {created.between}
          <span className={cx(styles['whole'])}>{created.place}</span>
          {created.end}
        </Text>
        <Button type="button" fullWidth onClick={() => router.push(LOGIN_PATH)}>
          {SIGNUP_TEXTS.backToLogin}
        </Button>
      </Stack>
    );
  };

  return (
    <main className={cx(styles['main'])}>
      <AuthScreen
        photo={<Image src={connexionPhoto} alt="" fill sizes="(min-width: 905px) 50vw, 1px" />}
        caption={{
          title: 'DJAFAT · Administration',
          text: 'Commandes, restaurants, livreurs et paiements',
        }}
      >
        {/* R2: the sign-in's frame — the logo and the form on a white card. */}
        <div ref={card} className={authCardClassName}>
          <Stack gap="lg">
            <AuthBrand logo={logo} appName="Admin" />
            <StepIn key={step.kind}>
              {step.kind === 'form' && formStep}
              {step.kind === 'code' && codeStep(step)}
              {step.kind === 'created' && createdStep(step.phone)}
            </StepIn>
          </Stack>
        </div>
      </AuthScreen>
    </main>
  );
}
