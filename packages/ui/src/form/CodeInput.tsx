'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { cx } from '../utils/cx.js';
import { visuallyHiddenStyle } from '../utils/visually-hidden-style.js';
import { Label } from '../typography/Typography.js';
import { Icon } from '../icons/Icon.js';
import styles from './Form.module.css';

export interface CodeInputProps {
  /** « Code à 6 chiffres » — the field's name, read by screen readers. */
  readonly label: string;
  /** The digits kept so far (the screen filters what is typed, e.g. `codeFromInput`). */
  readonly value: string;
  /** What was typed or pasted, as is. */
  readonly onChange: (typed: string) => void;
  /** Called once when the value reaches `length` digits (SPEC-029-03 R2). */
  readonly onComplete?: (code: string) => void;
  readonly length?: number;
  readonly error?: string | undefined;
  readonly autoFocus?: boolean;
  readonly disabled?: boolean;
  readonly hideLabel?: boolean;
  /** An element that describes the code (« envoyé à a•••@gmail.com »). */
  readonly describedBy?: string;
}

/**
 * FEAT-029 (SPEC-029-03 R1, R2): six boxes drawn over ONE field, so the
 * phone's code suggestion and pasting work (`one-time-code`, numeric
 * keyboard). The boxes are decoration; the field is what a screen reader
 * reads. `onComplete` fires when the last digit arrives, once per code typed.
 */
export function CodeInput({
  label,
  value,
  onChange,
  onComplete,
  length = 6,
  error,
  autoFocus = false,
  disabled = false,
  hideLabel = false,
  describedBy,
}: CodeInputProps) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  const field = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const previous = useRef(value);
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    if (value.length === length && previous.current.length < length) complete.current?.(value);
    previous.current = value;
  }, [value, length]);

  const current = Math.min(value.length, length - 1);
  return (
    <div className={styles['field']}>
      <Label htmlFor={id} style={hideLabel ? visuallyHiddenStyle : undefined}>
        {label}
      </Label>
      <div className={cx(styles['codeBoxes'], error && styles['codeInvalid'])}>
        <input
          ref={field}
          id={id}
          className={styles['codeControl']}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={cx(describedBy, errorId) || undefined}
        />
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={cx(
              styles['codeBox'],
              value[i] !== undefined && styles['codeBoxFilled'],
              focused && i === current && styles['codeBoxCurrent'],
            )}
          >
            {value[i] ?? ''}
          </span>
        ))}
      </div>
      {error && (
        <p id={errorId} className={styles['errorText']} role="alert">
          <Icon name="circle-alert" size={16} className={styles['errorIcon']} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
