'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon, SearchInput, cx } from '@djafat/ui';
import { CategoryIcon } from '@djafat/ui/category-icon';
import { foundCategories, type DishCategory } from '@/lib/dish-category';
import { categoryLinks } from '@/lib/support';
import { useContacts } from '@/lib/use-contacts';
import styles from './CategorySelect.module.css';

/**
 * FEAT-052 (SPEC-052-01 R3): « Catégorie » — a dropdown of DJAFAT's list, each category with its icon
 * and its name. A native list cannot draw an icon: this one is a button that opens a search field and
 * its list (the ARIA « combobox » pattern), in the form itself, so that the panel never cuts it.
 * Arrows and « Entrée » choose, « Échap » closes it and not the panel.
 */
export function CategorySelect({
  name,
  value,
  categories,
  onChange,
  error,
}: {
  readonly name?: string;
  readonly value: string;
  readonly categories: readonly DishCategory[];
  readonly onChange: (value: string) => void;
  readonly error?: string | null | undefined;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const { whatsapp } = categoryLinks(useContacts());

  const chosen = categories.find((category) => category.value === value);
  const groups = foundCategories(categories, typed);
  const options = groups.flatMap((group) => group.categories);
  const current = options.find((option) => option.value === active) ?? options[0];
  const optionId = (option: DishCategory) => `${id}-${option.value}`;

  // The option the arrows are on stays in view.
  const currentId = open && current ? optionId(current) : undefined;
  useEffect(() => {
    if (!currentId) return;
    const option = document.getElementById(currentId);
    const box = list.current;
    if (!option || !box) return;
    const above = option.offsetTop - box.scrollTop;
    if (above < 0 || above + option.offsetHeight > box.clientHeight) {
      box.scrollTop = option.offsetTop - (box.clientHeight - option.offsetHeight) / 2;
    }
  }, [currentId]);

  function show() {
    setTyped('');
    setActive(value || null);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function choose(option: DishCategory) {
    onChange(option.value);
    close();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Enter') {
      // Never sends the dish's form.
      event.preventDefault();
      if (current) choose(current);
      return;
    }
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step === 0 || options.length === 0) return;
    event.preventDefault();
    const at = current ? options.indexOf(current) : -1;
    setActive(options[(at + step + options.length) % options.length]?.value ?? null);
  }

  return (
    <div className={cx(styles['field'])}>
      <span id={`${id}-label`} className={cx(styles['label'])}>
        Catégorie
      </span>
      <button
        ref={button}
        type="button"
        name={name}
        className={cx(styles['button'], error && styles['invalid'])}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (open ? close() : show())}
      >
        <CategoryIcon icon={chosen?.icon} size={20} className={cx(styles['icon'])} />
        <span id={`${id}-value`} className={cx(styles['value'], !chosen && styles['empty'])}>
          {chosen?.label ?? 'Choisir une catégorie'}
        </span>
        <Icon name="chevron-down" size={20} className={cx(open && styles['up'])} />
      </button>
      {error && (
        <p id={`${id}-error`} className={cx(styles['error'])} role="alert">
          <Icon name="circle-alert" size={16} />
          {error}
        </p>
      )}

      {open && (
        // The keys of the search field; the list itself is never focused.
        <div className={cx(styles['panel'])} onKeyDown={onKeyDown}>
          <SearchInput
            label="Chercher une catégorie"
            placeholder="Pizza, poulet, jus…"
            autoFocus
            autoComplete="off"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setActive(null);
            }}
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls={`${id}-list`}
            aria-activedescendant={currentId}
          />
          <div
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-label="Catégories"
            className={cx(styles['list'])}
          >
            {groups.map((group) => (
              <div key={group.key} role="group" aria-labelledby={`${id}-g-${group.key}`}>
                <p id={`${id}-g-${group.key}`} className={cx(styles['group'])}>
                  {group.label}
                </p>
                {group.categories.map((option) => (
                  <div
                    key={option.value}
                    id={optionId(option)}
                    role="option"
                    aria-selected={option.value === value}
                    className={cx(styles['option'], option === current && styles['active'])}
                    onClick={() => choose(option)}
                    onPointerMove={() => setActive(option.value)}
                  >
                    <CategoryIcon icon={option.icon} size={20} className={cx(styles['icon'])} />
                    <span className={cx(styles['value'])}>{option.label}</span>
                    {option.value === value && <Icon name="check" size={20} />}
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className={cx(styles['help'])} role="status">
            {options.length === 0 ? `Aucune catégorie pour « ${typed.trim()} ». ` : ''}
            Il en manque une ?{' '}
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noreferrer">
                Écrivez à DJAFAT, qui l’ajoute pour vous
              </a>
            ) : (
              'Écrivez à DJAFAT, qui l’ajoute pour vous'
            )}
            .
          </p>
        </div>
      )}
    </div>
  );
}
