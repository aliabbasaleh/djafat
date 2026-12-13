'use client';

import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '../utils/cx.js';
import { visuallyHiddenStyle } from '../utils/visually-hidden-style.js';
import { Label } from '../typography/Typography.js';
import { Icon } from '../icons/Icon.js';
import styles from './Form.module.css';

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'id'> {
  readonly label: string;
  readonly hideLabel?: boolean;
  readonly helpText?: string;
  readonly error?: string | undefined;
  readonly className?: string;
  /**
   * A fixed text in front of the box, not typed (FEAT-024: « +235 » before a
   * phone number). Announced with the field, after « indicatif ».
   */
  readonly leadingText?: string;
  /**
   * FEAT-029 (SPEC-029-03 R8): a control drawn inside the box, on the right
   * (the password's eye). The box keeps room for it.
   */
  readonly trailing?: ReactNode;
}

/** A labelled text input. `label` is mandatory — a placeholder is never an acceptable substitute for one. */
export function Input({
  label,
  hideLabel = false,
  helpText,
  error,
  className,
  leadingText,
  trailing,
  'aria-describedby': describedBy,
  ...rest
}: InputProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const leadingId = leadingText ? `${id}-leading` : undefined;
  // Audit FE-17: the help line hides while an error shows — the field then points at the error only.
  const helpId = helpText && !error ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const control = (
    <input
      id={id}
      className={cx(
        styles['control'],
        error && styles['invalid'],
        trailing ? styles['withTrailing'] : undefined,
        className,
      )}
      aria-invalid={error ? true : undefined}
      // FEAT-024 (SPEC-024-02 « UI »): « +235 » is part of the field's name.
      aria-labelledby={leadingId ? `${labelId} ${leadingId}` : undefined}
      aria-describedby={cx(describedBy, helpId, errorId) || undefined}
      {...rest}
    />
  );

  return (
    <div className={styles['field']}>
      <Label id={labelId} htmlFor={id} style={hideLabel ? visuallyHiddenStyle : undefined}>
        {label}
      </Label>
      {leadingText ? (
        <div className={styles['affixed']}>
          <span id={leadingId} className={styles['leading']}>
            <span style={visuallyHiddenStyle}>{`, indicatif ${leadingText}`}</span>
            <span aria-hidden="true">{leadingText}</span>
          </span>
          {control}
        </div>
      ) : trailing ? (
        <div className={styles['trailingWrap']}>
          {control}
          <span className={styles['trailing']}>{trailing}</span>
        </div>
      ) : (
        control
      )}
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
