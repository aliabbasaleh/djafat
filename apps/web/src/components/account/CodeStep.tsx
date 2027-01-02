'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Heading, Stack, Text } from '@djafat/ui';
import { Alert, Button, Checkbox, CodeInput } from '@/components/ui-client';
import { RESEND_COOLDOWN_SECONDS, codeFromInput } from '@/lib/account';
import styles from './account.module.css';

interface CodeStepProps {
  readonly title: string;
  /** e.g. « Entrez le code à 6 chiffres envoyé à a***@gmail.com (valable 5 min). » */
  readonly intro: string;
  readonly busy: boolean;
  readonly error: string | null;
  readonly submitLabel?: string | undefined;
  /** New device only (FEAT-020-VIS03): « Se souvenir de cet appareil ». */
  readonly remember?:
    | { readonly checked: boolean; readonly onChange: (v: boolean) => void }
    | undefined;
  /** Shown above the code (the channel choice of a new device). */
  readonly before?: ReactNode;
  /** Shown under the code (the new password of a reset). */
  readonly children?: ReactNode;
  readonly onSubmit: (code: string) => void;
  readonly onResend?: (() => Promise<void>) | undefined;
  readonly onBack: () => void;
  /**
   * FEAT-029 (SPEC-029-03 R4): « Modifier l'adresse e-mail » or « Modifier le
   * numéro » when the back button returns to that field; « Retour » otherwise.
   */
  readonly backLabel?: string | undefined;
  /**
   * SPEC-029-03 R2: the code is sent at its sixth digit — except when more
   * fields follow it (a reset's new password).
   */
  readonly autoSubmit?: boolean | undefined;
}

/**
 * The code step (FEAT-020-VIS03): registration, new device, code-only login,
 * forgotten password. FEAT-029: six boxes over one field, sent at the sixth
 * digit. « Renvoyer le code » waits 60 s between two sends.
 */
export function CodeStep(props: CodeStepProps) {
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(RESEND_COOLDOWN_SECONDS);
  const autoSubmit = props.autoSubmit ?? true;

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    if (!props.onResend || wait > 0) return;
    await props.onResend();
    setWait(RESEND_COOLDOWN_SECONDS);
  }

  return (
    <form
      className={styles['panel']}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        // A code sent at its sixth digit is not sent again by Enter while it is checked.
        if (!props.busy) props.onSubmit(code);
      }}
    >
      <Stack gap="xs">
        <Heading level={2}>{props.title}</Heading>
        <Text tone="secondary">{props.intro}</Text>
      </Stack>
      {props.before}
      {props.error && <Alert tone="danger">{props.error}</Alert>}
      <CodeInput
        label="Code à 6 chiffres"
        value={code}
        onChange={(typed) => setCode(codeFromInput(typed))}
        {...(autoSubmit
          ? { onComplete: (full: string) => (props.busy ? undefined : props.onSubmit(full)) }
          : {})}
        autoFocus
      />
      {autoSubmit && (
        <p className={styles['hint']}>
          Le code se vérifie tout seul au 6ᵉ chiffre. Vous pouvez aussi le coller.
        </p>
      )}
      {props.children}
      {props.remember && (
        <Checkbox
          label="Se souvenir de cet appareil"
          checked={props.remember.checked}
          onChange={(e) => props.remember?.onChange(e.target.checked)}
        />
      )}
      <Button type="submit" loading={props.busy} fullWidth>
        {props.submitLabel ?? 'Vérifier'}
      </Button>
      {props.onResend && (
        <button
          type="button"
          className={`${styles['linkButton']} ${styles['centred']}`}
          disabled={wait > 0}
          onClick={() => void resend()}
        >
          {wait > 0 ? `Renvoyer le code (dans ${wait} s)` : 'Renvoyer le code'}
        </button>
      )}
      <Button type="button" variant="ghost" fullWidth onClick={props.onBack}>
        {props.backLabel ?? 'Retour'}
      </Button>
    </form>
  );
}
