'use client';

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../utils/cx.js';
import { visuallyHiddenStyle } from '../utils/visually-hidden-style.js';
import { Icon } from '../icons/Icon.js';
import { Input, type InputProps } from './Input.js';
import styles from './Form.module.css';

/** One rule of a new password, as the screen reads it (`passwordChecklist` in `@djafat/sdk`). */
export interface PasswordChecklistItem {
  readonly id: string;
  readonly label: string;
  readonly met: boolean;
}

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'trailing'> {
  /** A new password's rules, ticked as they are met (SPEC-029-03 R6). */
  readonly checklist?: readonly PasswordChecklistItem[];
  /**
   * FEAT-055 (SPEC-055-01 R6): « Mot de passe oublié ? », drawn on the label's line, at its end. It
   * comes after the field for the keyboard: Tab goes from the address to the password.
   */
  readonly forgot?: { readonly label: string; readonly onClick: () => void };
}

/**
 * FEAT-029 (SPEC-029-03 R6–R8): a password field with the eye (« Afficher » /
 * « Masquer », a real button named after the field), « Majuscules activées »
 * while Caps Lock is on and the field has the focus, and, for a new password,
 * the rules that tick green as they are met — grey until then, never red
 * while typing.
 */
export function PasswordInput({
  label,
  checklist,
  forgot,
  onKeyDown,
  onKeyUp,
  onBlur,
  'aria-describedby': describedBy,
  ...rest
}: PasswordInputProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const checklistId = checklist ? `${id}-rules` : undefined;
  const capsId = `${id}-caps`;

  const readCaps = (e: KeyboardEvent<HTMLInputElement>) =>
    setCapsLock(Boolean(e.getModifierState?.('CapsLock')));

  return (
    <div className={cx(styles['passwordInput'], forgot && styles['withForgot'])}>
      <Input
        label={label}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-describedby={cx(describedBy, checklistId, capsLock && capsId) || undefined}
        onKeyDown={(e) => {
          readCaps(e);
          onKeyDown?.(e);
        }}
        onKeyUp={(e) => {
          readCaps(e);
          onKeyUp?.(e);
        }}
        onBlur={(e) => {
          setCapsLock(false);
          onBlur?.(e);
        }}
        trailing={
          <button
            type="button"
            className={styles['reveal']}
            aria-label={visible ? `Masquer : ${label}` : `Afficher : ${label}`}
            onClick={() => setVisible((v) => !v)}
          >
            <Icon name={visible ? 'eye-off' : 'eye'} size={16} />
            <span aria-hidden="true">{visible ? 'Masquer' : 'Afficher'}</span>
          </button>
        }
        {...rest}
      />
      {forgot && (
        <button type="button" className={styles['forgot']} onClick={forgot.onClick}>
          {forgot.label}
        </button>
      )}
      <p id={capsId} className={styles['capsHint']} aria-live="polite">
        {capsLock && (
          <span className={styles['capsBadge']}>
            <Icon name="arrow-big-up" size={16} />
            Majuscules activées
          </span>
        )}
      </p>
      {checklist && (
        <ul id={checklistId} className={styles['checklist']}>
          {checklist.map((rule) => (
            <li
              key={rule.id}
              className={cx(styles['checklistItem'], rule.met && styles['checklistMet'])}
            >
              <Icon name={rule.met ? 'circle-check' : 'circle'} size={16} />
              <span>{rule.label}</span>
              <span style={visuallyHiddenStyle}>{rule.met ? ' : fait' : ' : à faire'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * FEAT-055 (SPEC-055-01 R6): a new password and its confirmation, side by side from 600 px — the
 * rules under both, over the whole width, and the eyes without their word. Takes the two
 * `PasswordInput`, the one with the rules first.
 */
export function PasswordPair({ children }: { readonly children: ReactNode }) {
  return <div className={styles['passwordPair']}>{children}</div>;
}
