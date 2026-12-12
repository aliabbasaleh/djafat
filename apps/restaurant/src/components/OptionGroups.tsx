'use client';

import { useState } from 'react';
import type { ManagementOptionGroup } from '@djafat/sdk';
import { Icon, VisuallyHidden, cx } from '@djafat/ui';
import { Button, Input, Switch } from '@/components/ui-client';
import {
  MAX_OPTIONS,
  deltaText,
  withRequired,
  type GroupField,
  type GroupRules,
  type NewGroupForm,
} from '@/lib/menu';
import styles from './DishPanel.module.css';

const TYPE_TEXT = { single: 'Un seul choix', multiple: 'Plusieurs' } as const;

/**
 * FEAT-032 (SPEC-032-05 R4): one of a dish's option groups — its name, its type (fixed at creation), « Obligatoire »
 * and its options with their price change. « Modifier » opens the name, the minimum and the maximum; a message
 * keeps them open. The options are read only: the server cannot change them yet.
 */
export function ExistingGroup({
  group,
  rules,
  currency,
  message,
  onChange,
  onBlur,
}: {
  readonly group: ManagementOptionGroup;
  readonly rules: GroupRules;
  readonly currency: string;
  /** The message under one of the group's fields (`group:<id>:<field>` in the panel). */
  readonly message: (field: GroupField) => string | undefined;
  readonly onChange: (rules: GroupRules, field: GroupField) => void;
  readonly onBlur: (field: GroupField) => void;
}) {
  const [open, setOpen] = useState(false);
  const faulty = Boolean(message('name') || message('min') || message('max'));
  const editing = open || faulty;
  const key = (field: GroupField) => `group:${group.id}:${field}`;
  return (
    <section className={cx(styles['group'])} aria-label={`Groupe d’options ${group.name}`}>
      <div className={cx(styles['groupHead'])}>
        <h4 className={cx(styles['groupName'])}>{rules.name.trim() || group.name}</h4>
        {!faulty && (
          <Button
            type="button"
            variant="ghost"
            size="md"
            aria-expanded={editing}
            onClick={() => setOpen((current) => !current)}
          >
            <Icon name="pencil" size={16} />
            {editing ? 'Fermer' : 'Modifier'}
            <VisuallyHidden>{` le groupe ${group.name}`}</VisuallyHidden>
          </Button>
        )}
      </div>
      <div className={cx(styles['groupRow'])}>
        <span className={cx(styles['segment'])} aria-hidden="true">
          {(['single', 'multiple'] as const).map((type) => (
            <span
              key={type}
              className={cx(
                styles['segmentItem'],
                rules.selectionType === type && styles['segmentOn'],
              )}
            >
              {TYPE_TEXT[type]}
            </span>
          ))}
        </span>
        <VisuallyHidden>{`${TYPE_TEXT[rules.selectionType]}, fixé à la création du groupe.`}</VisuallyHidden>
        <Switch
          className={cx(styles['inlineSwitch'])}
          label="Obligatoire"
          checked={rules.isRequired}
          onChange={(e) => onChange(withRequired(rules, e.target.checked), 'min')}
        />
      </div>
      {editing && (
        <div className={cx(styles['groupFields'])}>
          <Input
            name={key('name')}
            label="Nom du groupe"
            value={rules.name}
            onChange={(e) => onChange({ ...rules, name: e.target.value }, 'name')}
            onBlur={() => onBlur('name')}
            error={message('name')}
          />
          <div className={cx(styles['pair'])}>
            <Input
              name={key('min')}
              label="Minimum de choix"
              inputMode="numeric"
              value={rules.min}
              onChange={(e) => onChange({ ...rules, min: e.target.value }, 'min')}
              onBlur={() => onBlur('min')}
              error={message('min')}
            />
            <Input
              name={key('max')}
              label="Maximum de choix"
              inputMode="numeric"
              value={rules.max}
              onChange={(e) => onChange({ ...rules, max: e.target.value }, 'max')}
              onBlur={() => onBlur('max')}
              error={message('max')}
            />
          </div>
          <p className={cx(styles['note'])}>Les options de ce groupe ne se modifient pas encore.</p>
        </div>
      )}
      <ul className={cx(styles['options'])} aria-label={`Options de ${group.name}`}>
        {group.options.map((option) => (
          <li key={option.id}>
            <span>{option.name}</span>
            <span className={cx(styles['delta'])}>
              {deltaText(option.priceDelta.minor, currency)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** FEAT-032 (SPEC-032-05 R5): a new option group — its name, its type, « Obligatoire », its rules and its options. */
export function NewGroup({
  form,
  message,
  onChange,
  onBlur,
  onRemove,
}: {
  readonly form: NewGroupForm;
  /** The message under one of its fields (`new:<key>` in the panel). */
  readonly message: (key: string) => string | undefined;
  /** `key`: the field typed in (`name`, `min`, `option-0-name`…). */
  readonly onChange: (form: NewGroupForm, key: string) => void;
  readonly onBlur: (key: string) => void;
  readonly onRemove: () => void;
}) {
  const setOption = (index: number, patch: Partial<NewGroupForm['options'][number]>, key: string) =>
    onChange(
      {
        ...form,
        options: form.options.map((option, i) => (i === index ? { ...option, ...patch } : option)),
      },
      key,
    );
  const field = (key: string) => ({
    name: `new:${key}`,
    onBlur: () => onBlur(key),
    error: message(key),
  });
  return (
    <section
      className={cx(styles['group'], styles['newGroup'])}
      aria-label="Nouveau groupe d’options"
    >
      <div className={cx(styles['groupHead'])}>
        <h4 className={cx(styles['groupName'])}>Nouveau groupe</h4>
        <Button type="button" variant="ghost" size="md" onClick={onRemove}>
          <Icon name="x" size={16} />
          Retirer
          <VisuallyHidden> le nouveau groupe</VisuallyHidden>
        </Button>
      </div>
      <Input
        {...field('name')}
        label="Nom du groupe"
        placeholder="Taille, Sauce…"
        value={form.name}
        onChange={(e) => onChange({ ...form, name: e.target.value }, 'name')}
      />
      <fieldset className={cx(styles['types'])}>
        <legend className={cx(styles['typesLegend'])}>Les clients choisissent</legend>
        <span className={cx(styles['segment'])}>
          {(['single', 'multiple'] as const).map((type) => (
            <label
              key={type}
              className={cx(
                styles['segmentItem'],
                form.selectionType === type && styles['segmentOn'],
              )}
            >
              <input
                type="radio"
                className={cx(styles['segmentRadio'])}
                name="new-group-type"
                checked={form.selectionType === type}
                onChange={() =>
                  onChange(
                    { ...form, selectionType: type, ...(type === 'single' ? { max: '1' } : {}) },
                    'max',
                  )
                }
              />
              {TYPE_TEXT[type]}
            </label>
          ))}
        </span>
      </fieldset>
      <Switch
        className={cx(styles['inlineSwitch'])}
        label="Obligatoire"
        checked={form.isRequired}
        onChange={(e) => onChange(withRequired(form, e.target.checked), 'min')}
      />
      <div className={cx(styles['pair'])}>
        <Input
          {...field('min')}
          label="Minimum de choix"
          inputMode="numeric"
          value={form.min}
          onChange={(e) => onChange({ ...form, min: e.target.value }, 'min')}
        />
        <Input
          {...field('max')}
          label="Maximum de choix"
          inputMode="numeric"
          value={form.max}
          onChange={(e) => onChange({ ...form, max: e.target.value }, 'max')}
        />
      </div>
      <ol className={cx(styles['newOptions'])} aria-label="Options du nouveau groupe">
        {form.options.map((option, index) => (
          <li key={index} className={cx(styles['newOption'])}>
            <Input
              {...field(`option-${index}-name`)}
              label={`Option ${index + 1}`}
              placeholder={index === 0 ? 'Petite' : 'Grande'}
              value={option.name}
              onChange={(e) => setOption(index, { name: e.target.value }, `option-${index}-name`)}
            />
            <Input
              {...field(`option-${index}-delta`)}
              label="Écart de prix"
              aria-label={`Écart de prix de l’option ${index + 1}, en FCFA`}
              className={cx(styles['amountInput'])}
              trailing={
                <span className={cx(styles['unit'])} aria-hidden="true">
                  FCFA
                </span>
              }
              value={option.delta}
              onChange={(e) => setOption(index, { delta: e.target.value }, `option-${index}-delta`)}
            />
            {form.options.length > 1 && (
              <button
                type="button"
                className={cx(styles['removeOption'])}
                aria-label={`Retirer l’option ${index + 1}`}
                onClick={() =>
                  onChange(
                    { ...form, options: form.options.filter((_, i) => i !== index) },
                    'options',
                  )
                }
              >
                <Icon name="x" size={20} />
              </button>
            )}
          </li>
        ))}
      </ol>
      {message('options') && <p className={cx(styles['groupError'])}>{message('options')}</p>}
      {form.options.length < MAX_OPTIONS && (
        <Button
          type="button"
          variant="ghost"
          size="md"
          onClick={() =>
            onChange({ ...form, options: [...form.options, { name: '', delta: '0' }] }, 'options')
          }
        >
          <Icon name="plus" size={16} />
          Ajouter une option
        </Button>
      )}
    </section>
  );
}
