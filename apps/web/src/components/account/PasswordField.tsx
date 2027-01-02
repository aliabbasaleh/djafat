'use client';

import type { InputHTMLAttributes } from 'react';
import type { PasswordChecklistItem } from '@djafat/ui';
import { PasswordInput } from '@/components/ui-client';

interface PasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className' | 'id'> {
  readonly label: string;
  readonly error?: string | undefined;
  readonly autoComplete: 'current-password' | 'new-password';
  /** FEAT-029 (SPEC-029-03 R6): a new password's rules, ticked as they are met. */
  readonly checklist?: readonly PasswordChecklistItem[] | undefined;
  /** FEAT-055 (SPEC-055-01 R6): « Mot de passe oublié ? », at the end of the label's line. */
  readonly forgot?: { readonly label: string; readonly onClick: () => void } | undefined;
}

/**
 * A password input with « Afficher / Masquer » (FEAT-020-VIS01, VIS02), now
 * the kit's (FEAT-029): a drawn eye, « Majuscules activées », and the rules of
 * a new password. The toggle stays a real button named after the field.
 */
export function PasswordField({ label, error, checklist, forgot, ...rest }: PasswordFieldProps) {
  return (
    <PasswordInput
      label={label}
      {...(error ? { error } : {})}
      {...(checklist ? { checklist } : {})}
      {...(forgot ? { forgot } : {})}
      {...rest}
    />
  );
}
