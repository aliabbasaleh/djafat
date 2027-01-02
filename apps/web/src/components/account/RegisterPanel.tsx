'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { WHATSAPP_TEXT, afterSignup, whatsappForeignIntro, type SignedIn } from '@djafat/sdk';
import { AuthPair, StepIn, SuccessCheck, Text } from '@djafat/ui';
import { TermsNotice } from '@/components/site/TermsNotice';
import {
  Alert,
  Button,
  ErrorSummary,
  FieldSuggestion,
  Icon,
  Input,
  PasswordPair,
} from '@/components/ui-client';
import { api } from '@/lib/api';
import {
  DIAL_CODE,
  SIGNUP_STEP_FIELDS,
  SUMMARY_MIN_FIELDS,
  accountErrorMessage,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  customerRegistration,
  emailSuggestionFor,
  emailSuggestionText,
  emailTypoCheck,
  groupPhoneInput,
  maskEmail,
  messageOf,
  passwordChecklist,
  phoneFieldShowsDialCode,
  problemsTitle,
  signupFieldErrors,
  validateRegisterForm,
  withServerErrors,
  type FieldChecks,
  type RegisterFormValues,
  type RegisterField,
} from '@/lib/account';
import { focusField, focusFirstInvalid } from './focus';
import { CodeStep } from './CodeStep';
import { PasswordField } from './PasswordField';
import { WhatsappStep } from './WhatsappStep';
import styles from './account.module.css';

interface RegisterPanelProps {
  /** A customer: the session is kept and the visitor goes on (FEAT-020, unchanged). */
  readonly onSignedIn: (result: SignedIn) => void;
  /** The session is kept, the WhatsApp step of a foreign number stays (SPEC-023-06 R3, R6). */
  readonly onSignedUp: (result: SignedIn) => void;
  /** « Se connecter » under a number that already has an account. */
  readonly onGoToLogin: () => void;
  /** FEAT-023 (SPEC-023-05 R4): the number that wrote on WhatsApp, already filled in. */
  readonly initialPhone?: string | null;
  /** `GET /auth/methods`: WhatsApp in service decides the step after the code (SPEC-023-06 R3). */
  readonly methods?: ReadonlyArray<{ id: string; available: boolean }> | null;
}

/**
 * What takes the focus once the screen on show has mounted (WCAG 2.4.3): the field the server
 * refused (SPEC-029-04 R5), the e-mail back from the code (SPEC-029-03 R4).
 */
type FocusTarget = 'refused' | 'email';
const FIELD_TO_FOCUS: Readonly<Record<FocusTarget, string>> = {
  refused: '[aria-invalid="true"]',
  email: '[data-field="email"]',
};

const EMPTY: RegisterFormValues = { fullName: '', phone: '', email: '', password: '', confirm: '' };
/** SPEC-029-04 R8: how long « Compte créé » stays before a customer goes on. */
const CREATED_PAUSE_MS = 700;

/** The form's fields, in screen order (SPEC-029-02 R4, R5). */
const FIELDS: readonly RegisterField[] = SIGNUP_STEP_FIELDS.account;

/** SPEC-029-03 R9: grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/**
 * « Créer un compte » (FEAT-020-VIS02): the customer's form, checked before sending (FEAT-024 rules
 * included), then the e-mail code. FEAT-045 (SPEC-045-01 R2): the site no longer asks which account.
 * FEAT-046, FEAT-048 (SPEC-046-03, SPEC-048-03): the courier signs up in the courier app, a
 * restaurant in its console — the site signs up customers only.
 *
 * FEAT-029: messages show when a field is left and go as soon as it is fixed, sending lists the
 * problems at the top (SPEC-029-02); the number is grouped, the password's rules tick as they are
 * met (SPEC-029-03); screens slide in (SPEC-029-04).
 */
export function RegisterPanel({
  onSignedIn,
  onSignedUp,
  onGoToLogin,
  initialPhone,
  methods,
}: RegisterPanelProps) {
  const [values, setValues] = useState<RegisterFormValues>(() => ({
    ...EMPTY,
    phone: initialPhone ?? '',
  }));
  /** FEAT-023 (SPEC-023-06 R3): the session of a foreign number, waiting for its WhatsApp step. */
  const [confirming, setConfirming] = useState<SignedIn | null>(null);
  const [checks, setChecks] = useState<FieldChecks<RegisterField>>({});
  /** SPEC-029-02 R5: the box at the top, after a refused sending of this screen. */
  const [summaryOn, setSummaryOn] = useState(false);
  const [general, setGeneral] = useState<string | null>(null);
  /** The last API error's code: the « Se connecter » link under the number depends on it. */
  const [errorCode, setErrorCode] = useState<string | null>(null);
  /** Review FEAT-045 S3, S6: asked with the change of screen, taken once it has mounted. */
  const [focusNext, setFocusNext] = useState<{ readonly target: FocusTarget } | null>(null);
  const [busy, setBusy] = useState(false);
  const [registration, setRegistration] = useState<{ id: string; email: string } | null>(null);
  /** SPEC-029-04 R8: a customer's account just created — « Compte créé », then on. */
  const [created, setCreated] = useState<SignedIn | null>(null);
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  /**
   * SPEC-029-02 R7: a field the server refused keeps its message until it changes — leaving it does
   * not check it again. With the focus on it (SPEC-029-04 R5), « Se connecter » under the number is
   * reached by leaving it (review FEAT-045 S6).
   */
  const refused = useRef(new Set<RegisterField>());

  useEffect(() => {
    if (!focusNext) return;
    form.current?.querySelector<HTMLElement>(FIELD_TO_FOCUS[focusNext.target])?.focus();
  }, [focusNext]);

  useEffect(() => {
    if (!created) return;
    const timer = setTimeout(() => onSignedIn(created), CREATED_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [created, onSignedIn]);

  /** Each field's rule — the words stay those of `@djafat/sdk` (SPEC-029-02 R6). */
  const rule = (field: RegisterField, v: RegisterFormValues): string | null =>
    validateRegisterForm(v)[field] ?? null;

  const changed = (field: RegisterField, next: RegisterFormValues) => {
    refused.current.delete(field);
    setChecks((c) => checkOnChange(c, field, next, rule));
  };
  const left = (field: RegisterField) => {
    if (!refused.current.has(field)) setChecks((c) => checkOnBlur(c, field, values, rule));
  };
  const message = (field: RegisterField) => messageOf(checks, field);
  const errorProp = (field: RegisterField) => (message(field) ? { error: message(field) } : {});

  const set = (field: keyof RegisterFormValues) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = field === 'phone' ? typedPhone(e) : e.target.value;
    const account: RegisterFormValues = {
      ...values,
      ...({ [field]: value } as Partial<RegisterFormValues>),
    };
    setValues((v) => ({ ...v, [field]: value }));
    changed(field, account);
    if (field === 'phone') setErrorCode(null);
    if (field === 'email') setEmailHint(null);
  };

  /** SPEC-029-02 R4, R5: every field of the screen; true when all are right. */
  function screenIsRight(): boolean {
    const result = checkOnSubmit(checks, FIELDS, values, rule);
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
    setGeneral(null);
    // A new sending checks every field of the screen again: the server's last refusal no longer stands.
    refused.current.clear();
    if (!screenIsRight()) return;
    if (stopForTypo()) return;
    setBusy(true);
    try {
      // SPEC-022-01-SC03: a customer's request is FEAT-020's, no type added.
      const { registrationId } = await api.auth.register(customerRegistration(values));
      setRegistration({ id: registrationId, email: values.email.trim().toLowerCase() });
    } catch (err) {
      const mapped = signupFieldErrors(err, "L'inscription n'a pas pu être envoyée.");
      refused.current = new Set(Object.keys(mapped.fields) as RegisterField[]);
      setChecks((c) => withServerErrors(c, mapped.fields));
      setGeneral(mapped.general);
      setErrorCode(mapped.code);
      // SPEC-029-04 R5: the focus on the refused field (review FEAT-045 S6).
      setFocusNext({ target: 'refused' });
    } finally {
      setBusy(false);
    }
  }

  /** The end of the sign-up: « Compte créé » for a moment, then the page asked for (SPEC-029-04 R8). */
  const finish = (result: SignedIn) => {
    setConfirming(null);
    setCreated(result);
  };

  if (created) {
    return (
      <StepIn key="created" later>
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
      <StepIn key="confirming" later>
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
          onConfirmed={() => finish(confirming)}
          backLabel={WHATSAPP_TEXT.later}
          backVariant="secondary"
          onBack={() => finish(confirming)}
        />
      </StepIn>
    );
  }

  if (registration) {
    return (
      <StepIn key="code" later>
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
                  type: 'customer',
                  phone: result.user.phone,
                  methods,
                });
                if (next === 'whatsapp_confirm') {
                  onSignedUp(result); // the session first: the confirmation is a signed-in route (R6)
                  setConfirming(result);
                } else {
                  finish(result);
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
            // SPEC-029-03 R4 (review FEAT-045 S3): back to the e-mail field.
            setRegistration(null);
            setGeneral(null);
            setFocusNext({ target: 'email' });
          }}
        />
      </StepIn>
    );
  }

  const phoneTaken = errorCode === 'PHONE_ALREADY_USED' && Boolean(message('phone'));
  const accountFields = (
    <>
      <AuthPair>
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
        <div>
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
        </div>
      </AuthPair>
      <div>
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
              setValues((v) => ({ ...v, email: emailHint }));
              changed('email', { ...values, email: emailHint });
            }
            setEmailHint(null);
            focusField(form.current, 'input[type="email"]');
          }}
        />
      </div>
      <PasswordPair>
        <PasswordField
          label="Mot de passe"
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
      </PasswordPair>
    </>
  );

  const problems = FIELDS.filter((f) => message(f));
  const showSummary = summaryOn && FIELDS.length >= SUMMARY_MIN_FIELDS && problems.length > 0;
  return (
    <StepIn key="form">
      <form
        ref={form}
        className={styles['panel']}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {/* No header: the tab « Créer un compte » is the form's title (FEAT-020). */}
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

        {accountFields}

        <Button type="submit" loading={busy} fullWidth>
          Créer mon compte
        </Button>
        <TermsNotice act="signup" />
        <p className={styles['hint']}>
          Un code de confirmation sera envoyé à votre adresse e-mail.
        </p>
      </form>
    </StepIn>
  );
}
