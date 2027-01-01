import { useRef, useState, type RefObject } from 'react';
import { Pressable, Text, View, type TextInput } from 'react-native';
import {
  WHATSAPP_ICON,
  WHATSAPP_TEXT,
  afterSignup,
  whatsappForeignIntro,
  type SignedIn,
} from '@djafat/sdk';
import { Button } from '../Button';
import { TermsNotice } from '../TermsNotice';
import { api } from '../../lib/api';
import {
  DIAL_CODE,
  accountErrorMessage,
  customerRegistration,
  emailSuggestionFor,
  emailSuggestionText,
  emailTypoCheck,
  maskEmail,
  phoneFieldShowsDialCode,
  signupFieldErrors,
  validateRegisterForm,
  type FieldErrors,
  type RegisterField,
  type RegisterFormValues,
} from '../../lib/account';
import { CodeStep } from './CodeStep';
import { Field } from './Field';
import { PictureLine, WhatsappStep } from './WhatsappStep';
import { accountStyles as s } from './styles';

/** The form's order: after a refusal, the first field in error takes the focus (WCAG 2.4.3). */
const FOCUS_ORDER: readonly RegisterField[] = ['fullName', 'phone', 'email', 'password', 'confirm'];

const EMPTY: RegisterFormValues = { fullName: '', phone: '', email: '', password: '', confirm: '' };
/**
 * « Créer un compte » in the app (FEAT-020-VIS02, SPEC-020-08): the customer's form, as on the
 * site, then the e-mail code. FEAT-048 (SPEC-048-07): no « Quel compte voulez-vous créer ? » any
 * more — a courier signs up in the courier app, a restaurant in its console.
 */
export function RegisterForm({
  onSignedIn,
  onSignedUp,
  onGoToLogin,
  initialPhone,
  methods,
}: {
  /** A customer: the session is kept and the app goes on (FEAT-020, unchanged). */
  readonly onSignedIn: (result: SignedIn) => Promise<void>;
  /** The session is kept, the WhatsApp step of a foreign number stays (SPEC-023-06 R3, R6). */
  readonly onSignedUp: (result: SignedIn) => Promise<void>;
  readonly onGoToLogin: () => void;
  /** FEAT-023 (SPEC-023-05 R4): the number that wrote on WhatsApp — filled in. */
  readonly initialPhone?: string | null;
  /** `GET /auth/methods`: WhatsApp in service decides the step after the code (SPEC-023-06 R3). */
  readonly methods?: ReadonlyArray<{ id: string; available: boolean }> | null;
}) {
  const [values, setValues] = useState<RegisterFormValues>(() => ({
    ...EMPTY,
    phone: initialPhone ?? '',
  }));
  /** FEAT-023 (SPEC-023-06 R3): the session of a foreign number, waiting for its WhatsApp step. */
  const [confirming, setConfirming] = useState<SignedIn | null>(null);
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [general, setGeneral] = useState<string | null>(null);
  /** The last API error's code: the « Se connecter » link under the number depends on it. */
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [registration, setRegistration] = useState<{ id: string; email: string } | null>(null);
  /** Focus targets (review of FEAT-024, note 1). */
  const fields = {
    fullName: useRef<TextInput>(null),
    phone: useRef<TextInput>(null),
    email: useRef<TextInput>(null),
    password: useRef<TextInput>(null),
    confirm: useRef<TextInput>(null),
  } satisfies Record<RegisterField, RefObject<TextInput | null>>;
  /** FEAT-024 (SPEC-024-04): the address already stopped once, and the suggestion shown. */
  const [emailWarned, setEmailWarned] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);

  /** After a refusal: the first field in error takes the focus. */
  function focusFirstError(found: FieldErrors<RegisterField>) {
    const first = FOCUS_ORDER.find((field) => found[field]);
    if (first) fields[first].current?.focus();
  }

  function clear(field: RegisterField) {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      if (field === 'password') delete next.confirm;
      return next;
    });
  }

  /** Editing a field clears its error; a new password also clears the confirmation's. */
  const set = (field: keyof RegisterFormValues) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    clear(field);
    if (field === 'phone') setErrorCode(null);
    if (field === 'email') setEmailHint(null);
  };

  async function submit() {
    const found = validateRegisterForm(values);
    setErrors(found);
    setGeneral(null);
    if (Object.keys(found).length > 0) {
      // SPEC-024-04 R2: a malformed address may still be a known provider mistyped.
      if (found.email) setEmailHint(emailSuggestionFor(values.email));
      focusFirstError(found);
      return;
    }
    // SPEC-024-04 R3, R4: a mistyped address stops the sending once.
    const typo = emailTypoCheck(values.email, emailWarned);
    setEmailWarned(typo.warned);
    setEmailHint(typo.suggestion);
    if (typo.suggestion) return;
    setBusy(true);
    try {
      // SPEC-022-01-SC03: a customer's request is FEAT-020's, no type added.
      const { registrationId } = await api.auth.register(customerRegistration(values));
      setRegistration({ id: registrationId, email: values.email.trim().toLowerCase() });
    } catch (err) {
      const mapped = signupFieldErrors(err, "L'inscription n'a pas pu être envoyée.");
      setErrors(mapped.fields);
      setGeneral(mapped.general);
      setErrorCode(mapped.code);
      focusFirstError(mapped.fields);
    } finally {
      setBusy(false);
    }
  }

  // FEAT-023 (SPEC-023-06 R3, FEAT-023-VIS03): a foreign number confirms itself by WhatsApp, or later.
  if (confirming) {
    return (
      <WhatsappStep
        purpose="confirm"
        before={
          <PictureLine
            icon={WHATSAPP_ICON.done}
            text={WHATSAPP_TEXT.accountCreated}
            style={s.success}
          />
        }
        intro={<Text style={s.intro}>{whatsappForeignIntro(confirming.user.phone)}</Text>}
        start={() => api.auth.startPhoneWhatsapp()}
        accountPhone={confirming.user.phone}
        confirmedContinue
        onConfirmed={() => void onSignedIn(confirming)}
        backLabel={WHATSAPP_TEXT.later}
        backVariant="secondary"
        onBack={() => void onSignedIn(confirming)}
      />
    );
  }

  if (registration) {
    return (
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
                // The session first: the confirmation is a signed-in route (SPEC-023-06 R6).
                await onSignedUp(result);
                setConfirming(result);
              } else {
                await onSignedIn(result);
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
        onBack={() => {
          setRegistration(null);
          setGeneral(null);
        }}
      />
    );
  }

  const phoneTaken = errorCode === 'PHONE_ALREADY_USED' && Boolean(errors.phone);
  return (
    <View style={s.form}>
      {general ? (
        <View style={s.errorBox}>
          <Text style={s.errorText}>{general}</Text>
        </View>
      ) : null}
      <Field
        inputRef={fields.fullName}
        label="Nom complet"
        value={values.fullName}
        onChangeText={set('fullName')}
        placeholder="Prénom Nom"
        textContentType="name"
        autoCapitalize="words"
        error={errors.fullName}
      />
      <Field
        inputRef={fields.phone}
        label="Numéro de téléphone"
        value={values.phone}
        onChangeText={set('phone')}
        placeholder="66 12 34 56"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        leadingText={phoneFieldShowsDialCode(values.phone) ? DIAL_CODE : undefined}
        error={errors.phone}
      />
      {phoneTaken ? (
        <Pressable accessibilityRole="button" onPress={onGoToLogin}>
          <Text style={s.link}>Se connecter</Text>
        </Pressable>
      ) : null}
      <Field
        inputRef={fields.email}
        label="E-mail"
        value={values.email}
        onChangeText={set('email')}
        placeholder="vous@gmail.com"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoCapitalize="none"
        error={errors.email}
        suggestion={
          emailHint
            ? {
                text: emailSuggestionText(emailHint),
                onAccept: () => {
                  setValues((v) => ({ ...v, email: emailHint }));
                  setEmailHint(null);
                  fields.email.current?.focus();
                },
              }
            : null
        }
      />
      <Field
        inputRef={fields.password}
        label="Mot de passe (8 caractères minimum)"
        secret
        textContentType="newPassword"
        value={values.password}
        onChangeText={set('password')}
        error={errors.password}
      />
      <Field
        inputRef={fields.confirm}
        label="Confirmer le mot de passe"
        secret
        textContentType="newPassword"
        value={values.confirm}
        onChangeText={set('confirm')}
        error={errors.confirm}
      />

      <Button label="Créer mon compte" loading={busy} fullWidth onPress={() => void submit()} />
      <TermsNotice act="signup" />
      <Text style={s.hint}>Un code de confirmation sera envoyé à votre adresse e-mail.</Text>
    </View>
  );
}
