'use client';

import type { ChangeEvent } from 'react';
import Link from 'next/link';
import {
  DIAL_CODE,
  emailSuggestionText,
  groupPhoneInput,
  passwordChecklist,
  phoneFieldShowsDialCode,
  type RegisterField,
  type RegisterFormValues,
} from '@djafat/sdk';
import { AuthPair, cx } from '@djafat/ui';
import { FieldSuggestion, Input, PasswordInput, PasswordPair } from '@/components/ui-client';
import { LOGIN_PATH, SIGNUP_TEXTS } from '@/lib/signup';
import styles from './Signup.module.css';

/** SPEC-029-03 R9: grouped while the caret is at the end; as typed when editing in the middle. */
function typedPhone(e: ChangeEvent<HTMLInputElement>): string {
  const { value, selectionStart } = e.target;
  return selectionStart === null || selectionStart >= value.length ? groupPhoneInput(value) : value;
}

/** FEAT-048 (SPEC-048-01 R2): « Vous » — the five fields of the person who answers for the restaurant. */
export function AccountFields({
  values,
  message,
  taken,
  emailHint,
  onChange,
  onLeave,
  onAcceptHint,
}: {
  readonly values: RegisterFormValues;
  readonly message: (field: RegisterField) => string | undefined;
  /** R5: the field whose number or address already has an account: « Se connecter » under it. */
  readonly taken: 'phone' | 'email' | null;
  /** SPEC-024-04: the address suggested for a mistyped one. */
  readonly emailHint: string | null;
  readonly onChange: (field: RegisterField, value: string) => void;
  readonly onLeave: (field: RegisterField) => void;
  readonly onAcceptHint: () => void;
}) {
  const signIn = (field: 'phone' | 'email') =>
    taken === field && message(field) ? (
      <Link className={cx(styles['link'])} href={LOGIN_PATH}>
        {SIGNUP_TEXTS.signIn}
      </Link>
    ) : null;
  return (
    <>
      <AuthPair>
        <Input
          label="Nom complet"
          autoComplete="name"
          autoCapitalize="words"
          placeholder="Prénom Nom"
          value={values.fullName}
          onChange={(e) => onChange('fullName', e.target.value)}
          onBlur={() => onLeave('fullName')}
          data-field="fullName"
          error={message('fullName')}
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
            onChange={(e) => onChange('phone', typedPhone(e))}
            onBlur={() => onLeave('phone')}
            data-field="phone"
            error={message('phone')}
            required
          />
          {signIn('phone')}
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
          onChange={(e) => onChange('email', e.target.value)}
          onBlur={() => onLeave('email')}
          data-field="email"
          error={message('email')}
          required
        />
        {signIn('email')}
        <FieldSuggestion
          text={emailHint ? emailSuggestionText(emailHint) : null}
          actionLabel="Oui, corriger"
          onAction={onAcceptHint}
        />
      </div>
      <PasswordPair>
        <PasswordInput
          label="Mot de passe"
          autoComplete="new-password"
          value={values.password}
          onChange={(e) => onChange('password', e.target.value)}
          onBlur={() => onLeave('password')}
          data-field="password"
          error={message('password')}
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
          onChange={(e) => onChange('confirm', e.target.value)}
          onBlur={() => onLeave('confirm')}
          data-field="confirm"
          error={message('confirm')}
          required
        />
      </PasswordPair>
    </>
  );
}
