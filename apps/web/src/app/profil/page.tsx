'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import {
  ApiClientError,
  EMAIL_TAKEN_MESSAGE,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  codeCheckError,
  codeFromInput,
  emailChangeErrors,
  emailSuggestionFor,
  emailSuggestionText,
  emailTypoCheck,
  fieldErrorsFromApi,
  loginEmailError,
  loginPasswordError,
  messageOf,
  personNameError,
  withServerErrors,
  type FieldChecks,
  type MeProfile,
} from '@djafat/sdk';
import { Container, Heading, Icon, Text, Stack, cx } from '@djafat/ui';
import { Alert, Button, CodeInput, FieldSuggestion, Input } from '@/components/ui-client';
import { api } from '@/lib/api';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  isAuthenticated,
  setSession,
} from '@/lib/auth-storage';
import { compteHref } from '@/lib/account';
import { signOut } from '@/lib/session';
import type { AuthMethods } from '@/components/account/LoginPanel';
import { PasswordSection } from '@/components/account/PasswordSection';
import { PhoneSection } from '@/components/account/PhoneSection';
import { WorkSection } from '@/components/account/WorkSection';
import { focusField, focusFirstInvalid } from '@/components/account/focus';
import styles from './page.module.css';

/** FEAT-044 (SPEC-044-05 R1 to R3): the fields of the name and e-mail forms. */
type NameField = 'fullName';
type EmailField = 'email' | 'emailPassword';

interface EmailValues {
  readonly email: string;
  readonly emailPassword: string;
}

const nameRule = (_field: NameField, name: string): string | null => personNameError(name);
const emailRule = (field: EmailField, v: EmailValues): string | null =>
  field === 'email' ? loginEmailError(v.email) : loginPasswordError(v.emailPassword);

/**
 * SPEC-045-01-SC08 (review FEAT-045 S1): the sign-in brings the account back to this very page,
 * `?devenir=` included — `/compte?redirect=%2Fprofil%3Fdevenir%3Dlivreur`.
 */
const signInHere = (): Route => compteHref(`/profil${window.location.search}`) as Route;

/**
 * "Mon profil": the name shown to the courier and the restaurant, the phone
 * number, and the e-mail (Gmail…) — adding and verifying it with a code makes
 * it usable to log in (FEAT-007). Sign-out lives here, out of the header.
 * FEAT-020 (SPEC-020-09): set or change the password, confirm the number.
 */
export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<MeProfile | null>(null);
  const [name, setName] = useState('');
  /** FEAT-024 (SPEC-024-03), FEAT-044 (SPEC-044-05 R2): the name's message, under the field. */
  const [nameChecks, setNameChecks] = useState<FieldChecks<NameField>>({});
  const [email, setEmail] = useState('');
  /** FEAT-044 (SPEC-044-05 R3): the e-mail's and the current password's messages. */
  const [emailChecks, setEmailChecks] = useState<FieldChecks<EmailField>>({});
  /** SPEC-044-05 R4: a refused code is said under the boxes, which stay filled. */
  const [codeError, setCodeError] = useState<string | null>(null);
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const nameForm = useRef<HTMLFormElement>(null);
  const emailForm = useRef<HTMLFormElement>(null);
  /** FEAT-020 SPEC-020-12 R1: an account with a password gives it to change its e-mail. */
  const [emailPassword, setEmailPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [methods, setMethods] = useState<AuthMethods | undefined>(undefined);
  /**
   * FEAT-022 (SPEC-022-08): `/profil?devenir=restaurant` opens that form. FEAT-046 (SPEC-046-03
   * R2): `devenir=livreur` opens nothing — an account becomes courier in the courier app.
   */
  const [restaurantAsked, setRestaurantAsked] = useState(false);
  const [message, setMessage] = useState<{
    tone: 'success' | 'danger' | 'info';
    text: string;
  } | null>(null);

  const load = useCallback(async () => {
    try {
      const profile = await api.auth.me();
      setMe(profile);
      setName(profile.fullName ?? '');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.push(signInHere());
      }
    }
  }, [router]);

  useEffect(() => {
    setRestaurantAsked(new URLSearchParams(window.location.search).get('devenir') === 'restaurant');
  }, []);

  useEffect(() => {
    api.auth
      .methods()
      .then((res) => setMethods(res.methods))
      .catch(() => setMethods(null));
  }, []);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push(signInHere());
      return;
    }
    void load();
  }, [load, router]);

  /** Keep the header's stored user in sync after a change. */
  function remember(profile: MeProfile) {
    const access = getAccessToken();
    const refresh = getRefreshToken();
    const stored = getStoredUser();
    if (access && refresh && stored) {
      setSession({ access, refresh, user: { ...stored, fullName: profile.fullName } });
    }
  }

  async function saveName() {
    setMessage(null);
    // SPEC-024-03: a person's name, letters only — checked before sending (SPEC-044-05 R1).
    const result = checkOnSubmit(nameChecks, ['fullName'], name, nameRule);
    setNameChecks(result.checks);
    if (result.problems.length > 0) {
      focusField(nameForm.current, 'input');
      return;
    }
    setBusy(true);
    try {
      const profile = await api.auth.updateName(name);
      setMe(profile);
      remember(profile);
      setMessage({ tone: 'success', text: 'Nom enregistré.' });
    } catch (err) {
      const mapped = fieldErrorsFromApi(
        err,
        ['fullName'] as const,
        "Le nom n'a pas pu être enregistré.",
      );
      setNameChecks((c) => withServerErrors(c, mapped.fields));
      if (mapped.general) setMessage({ tone: 'danger', text: mapped.general });
    } finally {
      setBusy(false);
    }
  }

  const emailValues: EmailValues = { email, emailPassword };
  const emailFields: readonly EmailField[] = me?.hasPassword
    ? ['email', 'emailPassword']
    : ['email'];

  async function sendEmailCode() {
    setMessage(null);
    // SPEC-044-05 R3: the address's shape and the current password, checked before sending.
    const result = checkOnSubmit(emailChecks, emailFields, emailValues, emailRule);
    setEmailChecks(result.checks);
    if (result.problems.length > 0) {
      // SPEC-024-04 R2: a malformed address may still be a known provider mistyped.
      if (result.problems.includes('email')) setEmailHint(emailSuggestionFor(email));
      focusFirstInvalid(emailForm.current);
      return;
    }
    // SPEC-024-04 R3, R4: a mistyped address stops the sending once.
    const typo = emailTypoCheck(email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    if (typo.suggestion) return;
    setBusy(true);
    setMessage(null);
    try {
      await api.auth.requestEmailVerification(email, me?.hasPassword ? emailPassword : undefined);
      setCodeSent(true);
      setCode('');
      setCodeError(null);
      setMessage({ tone: 'info', text: `Un code à 6 chiffres a été envoyé à ${email}.` });
    } catch (err) {
      // SPEC-044-05 R3: an error about a field goes under it; the others at the top.
      const mapped = emailChangeErrors(err, "Impossible d'envoyer le code. Vérifiez l'adresse.");
      const { email: emailError, currentPassword } = mapped.fields;
      if (emailError || currentPassword) {
        setEmailChecks((c) =>
          withServerErrors(c, {
            ...(emailError ? { email: emailError } : {}),
            ...(currentPassword ? { emailPassword: currentPassword } : {}),
          }),
        );
        focusFirstInvalid(emailForm.current);
      } else if (mapped.general) {
        setMessage({ tone: 'danger', text: mapped.general });
      }
    } finally {
      setBusy(false);
    }
  }

  async function confirmEmail(typed = code) {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    setCodeError(null);
    try {
      const replaced = Boolean(me?.email && me.emailVerified);
      const profile = await api.auth.confirmEmail(email, typed);
      setMe(profile);
      setCodeSent(false);
      setCode('');
      setEmail('');
      setEmailPassword('');
      setEmailChecks({});
      setMessage({
        tone: 'success',
        text: replaced
          ? 'E-mail changé : votre ancienne adresse a reçu une alerte, et vos appareils mémorisés vous redemanderont un code.'
          : 'E-mail vérifié : vous pouvez maintenant vous connecter avec lui.',
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'EMAIL_ALREADY_USED') {
        // SPEC-044-05 R3: under the address, which can be changed again.
        setCodeSent(false);
        setEmailChecks((c) => withServerErrors(c, { email: EMAIL_TAKEN_MESSAGE }));
      } else {
        // SPEC-044-05 R1, R4: a refused code under the boxes; the network or the server at the top.
        const { underCode, general } = codeCheckError(err);
        setCodeError(underCode);
        if (general) setMessage({ tone: 'danger', text: general });
      }
    } finally {
      setBusy(false);
    }
  }

  if (!me) {
    return (
      <Container as="main" maxWidth={480} className={cx(styles['main'])}>
        <Text tone="secondary">Chargement…</Text>
      </Container>
    );
  }

  return (
    <Container as="main" maxWidth={480} className={cx(styles['main'])}>
      <Stack gap="lg">
        <Heading level={1}>Mon profil</Heading>
        {message && <Alert tone={message.tone}>{message.text}</Alert>}

        <PhoneSection
          me={me}
          methods={methods}
          onUpdated={(profile) => {
            setMe(profile);
            setMessage({ tone: 'success', text: 'Numéro confirmé.' });
          }}
          cardClassName={styles['card'] ?? ''}
          labelClassName={styles['label'] ?? ''}
          valueClassName={styles['value'] ?? ''}
          okClassName={styles['ok'] ?? ''}
          mutedClassName={styles['muted'] ?? ''}
        />

        <section className={cx(styles['card'])}>
          <form
            ref={nameForm}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void saveName();
            }}
          >
            <Stack gap="sm">
              <Input
                label="Votre nom"
                helpText="Affiché au livreur et au restaurant."
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameChecks((c) => checkOnChange(c, 'fullName', e.target.value, nameRule));
                }}
                onBlur={() => setNameChecks((c) => checkOnBlur(c, 'fullName', name, nameRule))}
                {...(messageOf(nameChecks, 'fullName')
                  ? { error: messageOf(nameChecks, 'fullName') }
                  : {})}
                required
              />
              <Button type="submit" variant="secondary" disabled={busy}>
                Enregistrer le nom
              </Button>
            </Stack>
          </form>
        </section>

        <section className={cx(styles['card'])}>
          <p className={cx(styles['label'])}>E-mail (Gmail ou autre)</p>
          {me.email && me.emailVerified ? (
            <p className={cx(styles['value'])}>
              {me.email}{' '}
              <span className={cx(styles['ok'])}>
                <Icon name="circle-check" size={16} />
                vérifié
              </span>
            </p>
          ) : (
            <p className={cx(styles['muted'])}>
              Aucun e-mail vérifié. Ajoutez-en un pour pouvoir vous connecter avec.
            </p>
          )}
          <form
            ref={emailForm}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void (codeSent ? confirmEmail() : sendEmailCode());
            }}
          >
            <Stack gap="sm">
              <Input
                label={me.emailVerified ? 'Changer d’e-mail' : 'Ajouter un e-mail'}
                type="email"
                placeholder="vous@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailHint(null);
                  setEmailChecks((c) =>
                    checkOnChange(c, 'email', { ...emailValues, email: e.target.value }, emailRule),
                  );
                }}
                onBlur={() =>
                  setEmailChecks((c) => checkOnBlur(c, 'email', emailValues, emailRule))
                }
                {...(messageOf(emailChecks, 'email')
                  ? { error: messageOf(emailChecks, 'email') }
                  : {})}
                disabled={codeSent}
                required
              />
              <FieldSuggestion
                text={emailHint ? emailSuggestionText(emailHint) : null}
                actionLabel="Oui, corriger"
                onAction={() => {
                  if (emailHint) {
                    setEmail(emailHint);
                    setEmailChecks((c) =>
                      checkOnChange(c, 'email', { ...emailValues, email: emailHint }, emailRule),
                    );
                  }
                  setEmailHint(null);
                  focusField(emailForm.current, 'input[type="email"]');
                }}
              />
              {me.hasPassword && !codeSent && (
                <Input
                  label="Mot de passe actuel"
                  type="password"
                  autoComplete="current-password"
                  value={emailPassword}
                  onChange={(e) => {
                    setEmailPassword(e.target.value);
                    setEmailChecks((c) =>
                      checkOnChange(
                        c,
                        'emailPassword',
                        { ...emailValues, emailPassword: e.target.value },
                        emailRule,
                      ),
                    );
                  }}
                  onBlur={() =>
                    setEmailChecks((c) => checkOnBlur(c, 'emailPassword', emailValues, emailRule))
                  }
                  {...(messageOf(emailChecks, 'emailPassword')
                    ? { error: messageOf(emailChecks, 'emailPassword') }
                    : {})}
                  required
                />
              )}
              {codeSent && (
                <>
                  {/* SPEC-044-05 R4: the kit's six boxes — pasting works, sent at the 6th digit. */}
                  <CodeInput
                    label="Code à 6 chiffres"
                    value={code}
                    onChange={(typed) => {
                      setCode(codeFromInput(typed));
                      setCodeError(null);
                    }}
                    onComplete={(full) => void confirmEmail(full)}
                    {...(codeError ? { error: codeError } : {})}
                    autoFocus
                  />
                  <p className={cx(styles['muted'])}>
                    Le code se vérifie tout seul au 6ᵉ chiffre. Vous pouvez aussi le coller.
                  </p>
                </>
              )}
              <Button type="submit" disabled={busy}>
                {codeSent ? 'Vérifier le code' : 'Recevoir un code'}
              </Button>
              {codeSent && (
                <Button type="button" variant="ghost" onClick={() => setCodeSent(false)}>
                  Changer d’adresse
                </Button>
              )}
            </Stack>
          </form>
        </section>

        {/*
          FEAT-045 (SPEC-045-01 R3): the site speaks to customers only — this form shows only to an
          account arriving from the restaurant console's sign-up link (`/compte?inscription=restaurant`
          then `/profil?devenir=restaurant`). FEAT-046 (SPEC-046-03 R2): the courier's went to the
          courier app.
        */}
        {restaurantAsked && (
          <WorkSection
            me={me}
            onUpdated={setMe}
            cardClassName={styles['card'] ?? ''}
            labelClassName={styles['label'] ?? ''}
            mutedClassName={styles['muted'] ?? ''}
          />
        )}

        <PasswordSection
          me={me}
          onChanged={() => void load()}
          cardClassName={styles['card'] ?? ''}
          labelClassName={styles['label'] ?? ''}
          mutedClassName={styles['muted'] ?? ''}
        />

        <Button variant="ghost" fullWidth onClick={() => void signOut()}>
          Se déconnecter
        </Button>
      </Stack>
    </Container>
  );
}
