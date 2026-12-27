'use client';

import { useRef, useState } from 'react';
import type { MeProfile } from '@djafat/sdk';
import { Stack, cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { api } from '@/lib/api';
import {
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  fieldErrorsFromApi,
  loginPasswordError,
  messageOf,
  passwordChecklist,
  passwordSectionMode,
  validateNewPassword,
  withServerErrors,
  type FieldChecks,
} from '@/lib/account';
import { PasswordField } from './PasswordField';
import { focusFirstInvalid } from './focus';
import styles from './account.module.css';

type Field = 'currentPassword' | 'newPassword' | 'confirm';

interface PasswordValues {
  readonly current: string;
  readonly next: string;
  readonly confirm: string;
}

type Context = { email: string | null; phone: string; fullName: string | null };

interface PasswordSectionProps {
  readonly me: MeProfile;
  /** The profile changed (`hasPassword`): reload it. */
  readonly onChanged: () => void;
  readonly cardClassName: string;
  readonly labelClassName: string;
  readonly mutedClassName: string;
}

/**
 * « Mon profil » → « Mot de passe » (FEAT-020, SPEC-020-09 R1-R2): change it
 * (the current one is asked), set a first one (an account created by WhatsApp
 * or SMS), or first add an e-mail — a password logs in with the e-mail.
 */
export function PasswordSection(props: PasswordSectionProps) {
  const { me } = props;
  const mode = passwordSectionMode(me);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  // FEAT-044 (SPEC-044-05 R5): the sign-in's rule — nothing while typing, the message when left.
  const [checks, setChecks] = useState<FieldChecks<Field>>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  if (mode === 'needs-email') {
    return (
      <section className={cx(props.cardClassName)}>
        <p className={cx(props.labelClassName)}>Mot de passe</p>
        <p className={cx(props.mutedClassName)}>
          Ajoutez votre e-mail ci-dessus pour pouvoir vous connecter avec un mot de passe.
        </p>
      </section>
    );
  }

  const context: Context = { email: me.email, phone: me.phone, fullName: me.fullName };
  /** Each field's rule, with today's words (`validateNewPassword`, `loginPasswordError`). */
  const rule = (field: Field, v: PasswordValues): string | null => {
    if (field === 'currentPassword') return loginPasswordError(v.current);
    const found = validateNewPassword(v.next, v.confirm, context);
    return (field === 'newPassword' ? found.password : found.confirm) ?? null;
  };
  const fields: readonly Field[] =
    mode === 'change' ? ['currentPassword', 'newPassword', 'confirm'] : ['newPassword', 'confirm'];
  const values: PasswordValues = { current, next, confirm };
  const changed = (field: Field, patch: Partial<PasswordValues>) =>
    setChecks((c) => checkOnChange(c, field, { ...values, ...patch }, rule));
  const left = (field: Field) => setChecks((c) => checkOnBlur(c, field, values, rule));

  async function submit() {
    setMessage(null);
    const result = checkOnSubmit(checks, fields, values, rule);
    setChecks(result.checks);
    if (result.problems.length > 0) {
      focusFirstInvalid(form.current);
      return;
    }
    setBusy(true);
    try {
      await api.auth.changePassword(
        mode === 'change' ? { currentPassword: current, newPassword: next } : { newPassword: next },
      );
      setCurrent('');
      setNext('');
      setConfirm('');
      setChecks({});
      setMessage({
        tone: 'success',
        text: 'Mot de passe modifié. Vos autres appareils ont été déconnectés.',
      });
      props.onChanged();
    } catch (err) {
      const result = fieldErrorsFromApi(
        err,
        ['currentPassword', 'newPassword'] as const,
        'Le mot de passe n’a pas pu être changé.',
      );
      setChecks((c) => withServerErrors(c, result.fields));
      if (result.general) setMessage({ tone: 'danger', text: result.general });
      focusFirstInvalid(form.current);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={cx(props.cardClassName)}>
      <p className={cx(props.labelClassName)}>Mot de passe</p>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      <form
        ref={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Stack gap="sm">
          {mode === 'change' && (
            <PasswordField
              label="Mot de passe actuel"
              autoComplete="current-password"
              value={current}
              onChange={(e) => {
                setCurrent(e.target.value);
                changed('currentPassword', { current: e.target.value });
              }}
              onBlur={() => left('currentPassword')}
              error={messageOf(checks, 'currentPassword')}
              required
            />
          )}
          <PasswordField
            label="Nouveau mot de passe"
            autoComplete="new-password"
            value={next}
            onChange={(e) => {
              setNext(e.target.value);
              changed('newPassword', { next: e.target.value });
            }}
            onBlur={() => left('newPassword')}
            error={messageOf(checks, 'newPassword')}
            // SPEC-044-05 R5 (SPEC-029-03 R6): its three rules, ticked while typing.
            checklist={passwordChecklist(next, context).map((r) => ({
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
          <Button type="submit" variant="secondary" loading={busy}>
            {mode === 'change' ? 'Changer le mot de passe' : 'Définir un mot de passe'}
          </Button>
          {mode === 'set' && (
            <p className={styles['hint']}>
              Vous pourrez ensuite vous connecter avec votre e-mail et ce mot de passe.
            </p>
          )}
        </Stack>
      </form>
    </section>
  );
}
