'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  SUMMARY_MIN_FIELDS,
  acceptTeamSignIn,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  codeCheckError,
  emailSuggestionFor,
  emailTypoCheck,
  messageOf,
  problemsTitle,
  whatsappHelpHref,
  withServerErrors,
  type FieldChecks,
} from '@djafat/sdk';
import {
  AuthBrand,
  AuthScreen,
  Heading,
  Icon,
  Stack,
  StepIn,
  authCardClassName,
  cx,
} from '@djafat/ui';
import { AccountFields } from '@/components/AccountFields';
import { EmailCodeStep } from '@/components/EmailCodeStep';
import { RestaurantCreated } from '@/components/RestaurantCreated';
import { RestaurantDetailsFields, useNeighbourhoods } from '@/components/RestaurantDetailsFields';
import { HelpLine } from '@/components/HelpLine';
import { connexionPhoto, logo } from '@/components/brand';
import styles from '@/components/Signup.module.css';
import { Alert, Button, ErrorSummary } from '@/components/ui-client';
import { api } from '@/lib/api';
import { restaurantSessionKeeper } from '@/lib/auth-storage';
import {
  EMPTY_ACCOUNT,
  EMPTY_RESTAURANT,
  LOGIN_PATH,
  SIGNUP_TEXTS,
  signupRefusal,
  signupRequest,
  signupRule,
  signupStepFields,
  signupStepView,
  takenField,
  type RestaurantSignupField,
  type RestaurantSignupValues,
  type SignupStep,
} from '@/lib/signup';
import page from './page.module.css';

type Step =
  | { readonly kind: SignupStep }
  | { readonly kind: 'code'; readonly registrationId: string; readonly email: string }
  | { readonly kind: 'created' };

/**
 * What takes the focus once the screen on show has mounted (WCAG 2.4.3): the step's title, the
 * first field refused, or the address (« Modifier l’adresse e-mail »).
 */
type FocusTarget = 'title' | 'refused' | 'email';

/** SPEC-029-01 R4: the help line's WhatsApp link, DJAFAT's order number. */
const HELP_HREF = whatsappHelpHref(process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER']);
const readNeighbourhoods = () => api.auth.neighbourhoods();

/**
 * « Inscrire mon restaurant » in the restaurant console (FEAT-048, SPEC-048-01, F-87): « Vous »,
 * « Votre restaurant », then the code by e-mail. The right code makes the account and its
 * restaurant (a draft the customers do not see); its session is kept here, then « Compléter mon
 * dossier » opens the five steps. A visitor's page: a session already kept in this browser is not
 * read, the right code replaces it.
 */
export default function SignupPage() {
  const [step, setStep] = useState<Step>({ kind: 'account' });
  const [values, setValues] = useState<RestaurantSignupValues>({
    account: EMPTY_ACCOUNT,
    restaurant: EMPTY_RESTAURANT,
  });
  const [checks, setChecks] = useState<FieldChecks<RestaurantSignupField>>({});
  /** SPEC-029-02 R5: the list at the top, after a refused sending of this step. */
  const [summaryOn, setSummaryOn] = useState(false);
  const [general, setGeneral] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** SPEC-024-04: the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [focusNext, setFocusNext] = useState<{ readonly target: FocusTarget } | null>(null);
  /** R5, SC06: one request at a time — a second click before the answer sends nothing. */
  const sending = useRef(false);
  /** SPEC-029-02 R7: a field the server refused keeps its message until it changes. */
  const refused = useRef(new Set<RestaurantSignupField>());
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const neighbourhoods = useNeighbourhoods(step.kind === 'details', readNeighbourhoods);

  const focusField = (selector: string) =>
    card.current?.querySelector<HTMLElement>(selector)?.focus();

  useEffect(() => {
    if (!focusNext) return;
    if (focusNext.target === 'title') title.current?.focus();
    else
      focusField(focusNext.target === 'email' ? '[data-field="email"]' : '[aria-invalid="true"]');
  }, [focusNext]);

  const message = (field: RestaurantSignupField) => messageOf(checks, field);
  const left = (field: RestaurantSignupField) => {
    if (!refused.current.has(field)) setChecks((c) => checkOnBlur(c, field, values, signupRule));
  };
  const change = (field: RestaurantSignupField, next: RestaurantSignupValues) => {
    setValues(next);
    refused.current.delete(field);
    setChecks((c) => checkOnChange(c, field, next, signupRule));
    if (field === 'email') setEmailHint(null);
  };

  function show(next: Step, target: FocusTarget | null) {
    setStep(next);
    setSummaryOn(false);
    setGeneral(null);
    if (target) setFocusNext({ target });
  }

  /** SPEC-024-04 R3, R4: a mistyped address of a known provider stops the sending once. */
  function stopForTypo(): boolean {
    const typo = emailTypoCheck(values.account.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    return typo.suggestion !== null;
  }

  async function submit(current: SignupStep) {
    if (sending.current) return;
    setGeneral(null);
    // A new sending checks every field of the step again: the server's last refusal no longer stands.
    refused.current.clear();
    const result = checkOnSubmit(
      checks,
      signupStepFields(current, values.restaurant.neighbourhood),
      values,
      signupRule,
    );
    setChecks(result.checks);
    if (result.problems.length > 0) {
      setSummaryOn(true);
      if (result.problems.includes('email')) {
        setEmailHint(emailSuggestionFor(values.account.email));
      }
      setFocusNext({ target: 'refused' });
      return;
    }
    setSummaryOn(false);
    if (current === 'account') {
      if (!stopForTypo()) show({ kind: 'details' }, 'title');
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      const { registrationId } = await api.auth.register(signupRequest(values));
      setErrorCode(null);
      show(
        { kind: 'code', registrationId, email: values.account.email.trim().toLowerCase() },
        null,
      );
    } catch (err) {
      // R5: each refusal at its place — its step reopened, the focus on it, nothing typed lost.
      const refusal = signupRefusal(err);
      refused.current = new Set(Object.keys(refusal.fields) as RestaurantSignupField[]);
      setChecks((c) => withServerErrors(c, refusal.fields));
      setErrorCode(refusal.code);
      setGeneral(refusal.general);
      if (refusal.step) {
        setStep({ kind: refusal.step });
        setFocusNext({ target: 'refused' });
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  /** R6, R7: the right code — the session kept only if it carries a restaurant's role. */
  async function verify(registrationId: string, code: string) {
    try {
      const signedIn = await api.auth.verifyRegistration(registrationId, code);
      if ((await acceptTeamSignIn(signedIn, restaurantSessionKeeper)) === 'denied') {
        return { underCode: null, general: restaurantSessionKeeper.deniedMessage };
      }
      show({ kind: 'created' }, null);
      return null;
    } catch (err) {
      return codeCheckError(err);
    }
  }

  const form = (current: SignupStep) => {
    const view = signupStepView(current);
    const fields = signupStepFields(current, values.restaurant.neighbourhood);
    const problems = fields.filter((f) => message(f));
    return (
      <Stack gap="md">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void submit(current);
          }}
        >
          <Stack gap="md">
            <div className={cx(styles['stepHeader'])}>
              <div className={cx(styles['stepRow'])}>
                {current === 'details' && (
                  <button
                    type="button"
                    className={cx(styles['link'])}
                    disabled={busy}
                    onClick={() => show({ kind: 'account' }, 'title')}
                  >
                    <Icon name="arrow-left" size={16} />
                    {SIGNUP_TEXTS.back}
                  </button>
                )}
                <p className={cx(styles['stepCount'])}>{view.progress}</p>
              </div>
              <div
                className={cx(styles['progress'], styles[`progress${view.step}`])}
                role="progressbar"
                aria-label={view.progress}
                aria-valuemin={1}
                aria-valuemax={2}
                aria-valuenow={view.step}
                aria-valuetext={view.progress}
              >
                <span />
              </div>
              <div ref={title} tabIndex={-1} className={cx(styles['focusTarget'])}>
                <Heading level={2}>{view.title}</Heading>
              </div>
            </div>
            {general && <Alert tone="danger">{general}</Alert>}
            {summaryOn && fields.length >= SUMMARY_MIN_FIELDS && problems.length > 0 && (
              <ErrorSummary
                title={problemsTitle(problems.length)}
                items={problems.map((f) => ({
                  key: f,
                  message: message(f) ?? '',
                  onSelect: () => focusField(`[data-field="${f}"]`),
                }))}
              />
            )}
            {current === 'account' ? (
              <AccountFields
                values={values.account}
                message={message}
                taken={takenField(errorCode)}
                emailHint={emailHint}
                onChange={(field, value) =>
                  change(field, { ...values, account: { ...values.account, [field]: value } })
                }
                onLeave={left}
                onAcceptHint={() => {
                  if (emailHint) {
                    change('email', {
                      ...values,
                      account: { ...values.account, email: emailHint },
                    });
                  }
                  focusField('[data-field="email"]');
                }}
              />
            ) : (
              <RestaurantDetailsFields
                values={values.restaurant}
                neighbourhoods={neighbourhoods}
                message={message}
                onChange={(field, patch) =>
                  change(field, { ...values, restaurant: { ...values.restaurant, ...patch } })
                }
                onLeave={left}
              />
            )}
            <Button type="submit" loading={busy} fullWidth>
              {current === 'account' ? SIGNUP_TEXTS.next : SIGNUP_TEXTS.submit}
            </Button>
            {current === 'details' && <p className={cx(styles['hint'])}>{SIGNUP_TEXTS.hint}</p>}
          </Stack>
        </form>
        {/* R1: back to the sign-in — no other portal named (R9). */}
        <p className={cx(styles['switch'])}>
          {SIGNUP_TEXTS.haveAccount} <Link href={LOGIN_PATH}>{SIGNUP_TEXTS.signIn}</Link>
        </p>
      </Stack>
    );
  };

  return (
    <main className={cx(page['main'])}>
      <AuthScreen
        photo={<Image src={connexionPhoto} alt="" fill sizes="(min-width: 905px) 50vw, 1px" />}
        caption={{
          title: 'DJAFAT · Restaurant',
          text: 'Vos commandes et votre menu, en direct',
        }}
      >
        {/* R1: the sign-in's frame — the logo and the form on a white card. */}
        <div ref={card} className={authCardClassName}>
          <Stack gap="lg">
            <AuthBrand logo={logo} appName="Restaurant" />
            <StepIn key={step.kind}>
              {(step.kind === 'account' || step.kind === 'details') && form(step.kind)}
              {step.kind === 'code' && (
                <EmailCodeStep
                  email={step.email}
                  onVerify={(code) => verify(step.registrationId, code)}
                  onResend={async () => {
                    await api.auth.resendRegistration(step.registrationId);
                  }}
                  onChangeEmail={() => show({ kind: 'account' }, 'email')}
                />
              )}
              {step.kind === 'created' && (
                <RestaurantCreated
                  name={values.restaurant.restaurantName.trim().replace(/\s+/g, ' ')}
                />
              )}
            </StepIn>
          </Stack>
          <HelpLine href={HELP_HREF} />
        </div>
      </AuthScreen>
    </main>
  );
}
