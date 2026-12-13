'use client';

import { useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import { cx } from '../utils/cx.js';
import { visuallyHiddenStyle } from '../utils/visually-hidden-style.js';
import { Label } from '../typography/Typography.js';
import { Icon } from '../icons/Icon.js';
import styles from './Form.module.css';

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'id'> {
  readonly label: string;
  readonly hideLabel?: boolean;
  readonly children: ReactNode;
  readonly className?: string;
  /** FEAT-035: the same help line as `Input`, hidden while an error shows. */
  readonly helpText?: string;
  /** FEAT-035: the same error as `Input` — an icon and the text, `aria-invalid`, announced. */
  readonly error?: string | undefined;
}

/** A native `<select>` — deliberately not a custom listbox: full keyboard/screen-reader support for free. */
export function Select({
  label,
  hideLabel = false,
  children,
  className,
  helpText,
  error,
  'aria-describedby': describedBy,
  ...rest
}: SelectProps) {
  const id = useId();
  // The help line hides while an error shows: the field then points at the error only.
  const helpId = helpText && !error ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={styles['field']}>
      <Label htmlFor={id} style={hideLabel ? visuallyHiddenStyle : undefined}>
        {label}
      </Label>
      <select
        id={id}
        className={cx(styles['control'], error && styles['invalid'], className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={cx(describedBy, helpId, errorId) || undefined}
        {...rest}
      >
        {children}
      </select>
      {helpId && (
        <p id={helpId} className={styles['helpText']}>
          {helpText}
        </p>
      )}
      {error && (
        // FEAT-029 (SPEC-029-02 R6): an icon and the text, never the colour alone.
        <p id={errorId} className={styles['errorText']} role="alert">
          <Icon name="circle-alert" size={16} className={styles['errorIcon']} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
