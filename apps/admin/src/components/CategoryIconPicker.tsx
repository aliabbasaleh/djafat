'use client';

import { useId, useState } from 'react';
import { CATEGORY_ICON_CHOICES, nameMatches, type CategoryIconKey } from '@djafat/sdk';
import { Icon, SearchInput, cx } from '@djafat/ui';
import { CategoryIcon } from '@djafat/ui/category-icon';
import styles from './CategoryIconPicker.module.css';

/**
 * FEAT-052 (SPEC-052-01 R6): « Icône » — the library's hundred drawings as tiles, each with the words
 * that find it. Real radio buttons: the arrows move the choice. Nothing to upload, nothing to paste.
 */
export function CategoryIconPicker({
  value,
  onChange,
  error,
}: {
  readonly value: CategoryIconKey | null;
  readonly onChange: (icon: CategoryIconKey) => void;
  readonly error?: string | null;
}) {
  const id = useId();
  const [typed, setTyped] = useState('');
  const found = CATEGORY_ICON_CHOICES.filter((choice) => nameMatches(typed, choice.label));

  return (
    <fieldset
      className={cx(styles['picker'])}
      aria-describedby={error ? `${id}-error` : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className={cx(styles['legend'])}>Icône</legend>
      <SearchInput
        label="Chercher une icône"
        placeholder="Poisson, feu, gâteau…"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        // « Entrée » in this field looks for an icon; it does not save the category.
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault();
        }}
      />
      <div className={cx(styles['grid'])}>
        {found.length === 0 && (
          <p className={cx(styles['none'])} role="status">
            Aucune icône pour « {typed.trim()} ». Essayez un autre mot.
          </p>
        )}
        {found.map((choice) => (
          <label key={choice.key} className={cx(styles['tile'])}>
            <input
              type="radio"
              name={`${id}-icon`}
              value={choice.key}
              checked={value === choice.key}
              onChange={() => onChange(choice.key)}
              className={cx(styles['radio'])}
            />
            <CategoryIcon icon={choice.key} size={24} />
            <span className={cx(styles['name'])}>{choice.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className={cx(styles['error'])} role="alert">
          <Icon name="circle-alert" size={16} />
          {error}
        </p>
      )}
    </fieldset>
  );
}
