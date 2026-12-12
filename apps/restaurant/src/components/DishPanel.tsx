'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  problemsTitle,
  type FieldChecks,
  type ManagementCategory,
  type ManagementProduct,
} from '@djafat/sdk';
import { Icon, cx } from '@djafat/ui';
import {
  Alert,
  Button,
  Drawer,
  ErrorSummary,
  Input,
  Select,
  Switch,
  Textarea,
} from '@/components/ui-client';
import { ExistingGroup, NewGroup } from '@/components/OptionGroups';
import { errorText } from '@/lib/application';
import {
  dishFormOf,
  emptyNewGroup,
  panelFieldLabel,
  panelFields,
  panelProblem,
  rulesOf,
  type DishForm,
  type PanelValues,
} from '@/lib/menu';
import { photoForUpload } from '@/lib/photo';
import styles from './DishPanel.module.css';

/** What the API accepts for a dish's photo (D1.3.2). */
const PHOTO_TYPES = 'image/jpeg,image/png,image/webp';

export interface DishPanelNotice {
  readonly tone: 'success' | 'info' | 'danger';
  readonly text: string;
}

export interface DishSave {
  /** The dish as the panel opened it (null: a new dish) — what changed is measured against it. */
  readonly baseline: ManagementProduct | null;
  readonly values: PanelValues;
}

/** What « Enregistrer » gave: saved (a fresh panel follows), nothing to send, or refused — the dish read again. */
export type DishSaveResult =
  | { readonly kind: 'saved' }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'failed'; readonly product: ManagementProduct | null };

export interface DishPanelProps {
  /** The dish as the list shows it now — its photo, its availability; null for a new dish. */
  readonly product: ManagementProduct | null;
  /** A new dish's category. */
  readonly categoryId: string;
  readonly categories: readonly ManagementCategory[];
  readonly currency: string;
  /** From 905 px: a region on the right of the list; under it, a sheet from the bottom. */
  readonly wide: boolean;
  readonly notice: DishPanelNotice | null;
  readonly onClose: () => void;
  /** Something changed in the panel since the last notice. */
  readonly onEdited: () => void;
  readonly onSave: (save: DishSave) => Promise<DishSaveResult>;
  readonly onPhoto: (productId: string, photo: Blob) => Promise<void>;
}

/**
 * FEAT-032 (SPEC-032-05 R2 to R6): a dish's panel — on the right of the list from 905 px (a region named after its
 * title, the list still in view), a sheet from the bottom under it. The photo leaves at once; everything else
 * leaves with « Enregistrer », checked first with the FEAT-029 rule (on leaving a field, then all at sending, with
 * « N points à corriger » on top). « Annuler », the cross or Escape close it without saving (FEAT-032-Q16).
 */
export function DishPanel({
  product,
  categoryId,
  categories,
  currency,
  wide,
  notice,
  onClose,
  onEdited,
  onSave,
  onPhoto,
}: DishPanelProps) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const [baseline, setBaseline] = useState<ManagementProduct | null>(product);
  const [values, setValues] = useState<PanelValues>(() => ({
    form: dishFormOf(product, categoryId),
    rules: Object.fromEntries(
      (product?.optionGroups ?? []).map((group) => [group.id, rulesOf(group)]),
    ),
    newGroup: null,
  }));
  const [checks, setChecks] = useState<FieldChecks<string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  const groups = baseline?.optionGroups ?? [];
  const groupIds = groups.map((group) => group.id);
  const groupNames = Object.fromEntries(groups.map((group) => [group.id, group.name]));
  const title = baseline ? 'Modifier le plat' : 'Nouveau plat';

  // R1: « Disponible » switched in the list while the panel is open — the panel follows, nothing is undone.
  useEffect(() => {
    if (!product || !baseline || product.isAvailable === baseline.isAvailable) return;
    setBaseline({ ...baseline, isAvailable: product.isAvailable });
    setValues((current) => ({
      ...current,
      form: { ...current.form, isAvailable: product.isAvailable },
    }));
  }, [product, baseline]);

  // On a computer the panel takes the focus when it opens; under 905 px the sheet's own focus trap does.
  useEffect(() => {
    if (wide) titleRef.current?.focus();
  }, [wide]);

  // On a computer the panel stays within the window, its buttons in view. Beside a list longer than the window it
  // follows the page (pinned 16 px from the top once scrolled); beside a short list — the panel is then the tallest
  // thing on the page and cannot stay pinned — it takes the room below the heading, which no scroll changes (else
  // growing it would lengthen the page, and so on).
  useEffect(() => {
    if (!wide) return;
    const fit = () => {
      const panel = panelRef.current;
      const layout = panel?.parentElement;
      if (!panel || !layout) return;
      const list = layout.firstElementChild;
      const pageTop = layout.getBoundingClientRect().top + window.scrollY;
      const longList =
        list instanceof HTMLElement &&
        list !== panel &&
        list.offsetHeight > window.innerHeight - 32;
      const height = longList
        ? window.innerHeight - Math.max(panel.getBoundingClientRect().top, 16) - 16
        : window.innerHeight - pageTop - 16;
      panel.style.maxHeight = `${Math.max(360, Math.round(height))}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    document.addEventListener('scroll', fit, { capture: true, passive: true });
    return () => {
      window.removeEventListener('resize', fit);
      document.removeEventListener('scroll', fit, { capture: true });
    };
  }, [wide]);

  const message = (field: string) => messageOf(checks, field);

  function update(next: PanelValues, field: string) {
    setValues(next);
    setChecks((current) => checkOnChange(current, field, next, panelProblem));
    onEdited();
  }

  function setForm(patch: Partial<DishForm>, field: string | null) {
    const next = { ...values, form: { ...values.form, ...patch } };
    if (field) {
      update(next, field);
    } else {
      setValues(next);
      onEdited();
    }
  }

  function blur(field: string) {
    setChecks((current) => checkOnBlur(current, field, values, panelProblem));
  }

  function focusField(field: string) {
    // After the render that opens a faulty group's fields.
    window.requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const result = checkOnSubmit(checks, panelFields(groupIds, values), values, panelProblem);
    setChecks(result.checks);
    setSubmitted(true);
    const first = result.problems[0];
    if (first) {
      focusField(first);
      return;
    }
    setSaving(true);
    try {
      const result = await onSave({ baseline, values });
      // Refused part way: what passed is on the server — measured against it from now on, so the next « Enregistrer »
      // sends only what is left; what was typed stays.
      if (result.kind === 'failed' && result.product) {
        const fresh = result.product;
        setBaseline(fresh);
        setValues((current) => ({
          ...current,
          rules: {
            ...Object.fromEntries(fresh.optionGroups.map((group) => [group.id, rulesOf(group)])),
            ...current.rules,
          },
        }));
      }
    } finally {
      setSaving(false);
    }
  }

  const summary = submitted
    ? panelFields(groupIds, values).flatMap((field) => {
        const text = message(field);
        return text
          ? [
              {
                key: field,
                message: `${panelFieldLabel(field, groupNames)} : ${text}`,
                onSelect: () => focusField(field),
              },
            ]
          : [];
      })
    : [];
  const descriptionError = message('dish:description');
  const categoryError = message('dish:categoryId');

  const form = (
    <form
      ref={formRef}
      className={cx(styles['form'], wide && styles['formWide'])}
      noValidate
      onSubmit={(event) => void submit(event)}
    >
      <div className={cx(styles['body'])}>
        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
        <ErrorSummary title={problemsTitle(summary.length)} items={summary} />

        <DishPhoto product={baseline ? product : null} onPhoto={onPhoto} />

        <Input
          name="dish:name"
          label="Nom du plat"
          value={values.form.name}
          onChange={(e) => setForm({ name: e.target.value }, 'dish:name')}
          onBlur={() => blur('dish:name')}
          error={message('dish:name')}
        />
        <Textarea
          name="dish:description"
          label="Description"
          rows={3}
          value={values.form.description}
          onChange={(e) => setForm({ description: e.target.value }, 'dish:description')}
          onBlur={() => blur('dish:description')}
          {...(descriptionError ? { error: descriptionError } : {})}
        />
        <div className={cx(styles['pair'])}>
          <Input
            name="dish:price"
            label="Prix"
            aria-label="Prix en FCFA"
            inputMode="numeric"
            className={cx(styles['amountInput'])}
            trailing={
              <span className={cx(styles['unit'])} aria-hidden="true">
                FCFA
              </span>
            }
            value={values.form.price}
            onChange={(e) => setForm({ price: e.target.value }, 'dish:price')}
            onBlur={() => blur('dish:price')}
            error={message('dish:price')}
          />
          <div>
            <Select
              name="dish:categoryId"
              label="Catégorie"
              value={values.form.categoryId}
              onChange={(e) => setForm({ categoryId: e.target.value }, 'dish:categoryId')}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            {categoryError && <p className={cx(styles['fieldError'])}>{categoryError}</p>}
          </div>
        </div>

        <SwitchCard
          label="Disponible aujourd’hui"
          help="Éteint, le plat est marqué « Épuisé » chez les clients."
          checked={values.form.isAvailable}
          onChange={(on) => setForm({ isAvailable: on }, null)}
        />
        <SwitchCard
          label="Visible au menu"
          help="Éteint, le plat n’apparaît plus au menu des clients."
          checked={values.form.isActive}
          onChange={(on) => setForm({ isActive: on }, null)}
        />

        <h3 className={cx(styles['sectionLabel'])}>Options du plat</h3>
        {groups.length === 0 && !values.newGroup && (
          <p className={cx(styles['note'])}>
            Aucune option pour ce plat : une taille, une sauce, un supplément…
          </p>
        )}
        {groups.map((group) => {
          const rules = values.rules[group.id];
          if (!rules) return null;
          return (
            <ExistingGroup
              key={group.id}
              group={group}
              rules={rules}
              currency={currency}
              message={(field) => message(`group:${group.id}:${field}`)}
              onChange={(next, field) =>
                update(
                  { ...values, rules: { ...values.rules, [group.id]: next } },
                  `group:${group.id}:${field}`,
                )
              }
              onBlur={(field) => blur(`group:${group.id}:${field}`)}
            />
          );
        })}
        {values.newGroup ? (
          <NewGroup
            form={values.newGroup}
            message={(key) => message(`new:${key}`)}
            onChange={(next, key) => update({ ...values, newGroup: next }, `new:${key}`)}
            onBlur={(key) => blur(`new:${key}`)}
            onRemove={() => {
              setValues({ ...values, newGroup: null });
              setChecks((current) =>
                Object.fromEntries(
                  Object.entries(current).filter(([field]) => !field.startsWith('new:')),
                ),
              );
            }}
          />
        ) : (
          <button
            type="button"
            className={cx(styles['addGroup'])}
            onClick={() => {
              setValues({ ...values, newGroup: emptyNewGroup() });
              focusField('new:name');
            }}
          >
            <Icon name="plus" size={16} />
            Ajouter un groupe d’options
          </button>
        )}
      </div>

      <div className={cx(styles['footer'])}>
        <Button type="submit" size="lg" loading={saving} disabled={saving}>
          Enregistrer
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={onClose}>
          Annuler
        </Button>
      </div>
    </form>
  );

  if (!wide) {
    return (
      <Drawer open onClose={onClose} title={title} side="bottom" className={cx(styles['sheet'])}>
        {form}
      </Drawer>
    );
  }
  return (
    <section
      ref={panelRef}
      className={cx(styles['panel'])}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        onClose();
      }}
    >
      <div className={cx(styles['panelHead'])}>
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className={cx(styles['panelTitle'])}>
          {title}
        </h2>
        <button
          type="button"
          className={cx(styles['close'])}
          aria-label="Fermer le panneau"
          onClick={onClose}
        >
          <Icon name="x" size={24} />
        </button>
      </div>
      {form}
    </section>
  );
}

/** R3: the dish's photo — sent as soon as it is chosen, shown without reloading; a new dish is saved first. */
function DishPhoto({
  product,
  onPhoto,
}: {
  readonly product: ManagementProduct | null;
  readonly onPhoto: (productId: string, photo: Blob) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const hintId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!product) {
    return (
      <div className={cx(styles['photoLater'])}>
        <Icon name="camera" size={24} />
        <p>Enregistrez le plat pour ajouter sa photo.</p>
      </div>
    );
  }

  const productId = product.id;
  function pick(file: File) {
    setBusy(true);
    setError(null);
    void photoForUpload(file)
      .then((photo) => onPhoto(productId, photo))
      .catch((err: unknown) => setError(errorText(err, 'La photo n’a pas pu être envoyée.')))
      .finally(() => setBusy(false));
  }

  return (
    <div className={cx(styles['photo'])}>
      <div className={cx(styles['photoFrame'])}>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={`Photo de ${product.name}`}
            className={cx(styles['photoImage'])}
          />
        ) : (
          <div className={cx(styles['photoNone'])} aria-hidden="true">
            <Icon name="utensils" size={24} />
          </div>
        )}
        <button
          type="button"
          className={cx(styles['photoButton'])}
          disabled={busy}
          aria-describedby={hintId}
          onClick={() => input.current?.click()}
        >
          <Icon name="camera" size={16} />
          {busy
            ? 'Envoi de la photo…'
            : product.imageUrl
              ? 'Changer la photo'
              : 'Choisir une photo'}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        className={cx(styles['fileInput'])}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) pick(file);
        }}
      />
      <span id={hintId} className={cx(styles['srOnly'])}>
        JPEG, PNG ou WebP, 5 Mo au plus.
      </span>
      {error && (
        <p className={cx(styles['photoError'])} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** R3: « Disponible aujourd’hui », « Visible au menu » — the switch, and what it does in words. */
function SwitchCard({
  label,
  help,
  checked,
  onChange,
}: {
  readonly label: string;
  readonly help: string;
  readonly checked: boolean;
  readonly onChange: (on: boolean) => void;
}) {
  const helpId = useId();
  return (
    <div className={cx(styles['switchCard'])}>
      <Switch
        className={cx(styles['switchRow'])}
        tone="success"
        label={label}
        checked={checked}
        aria-describedby={helpId}
        onChange={(e) => onChange(e.target.checked)}
      />
      <p id={helpId} className={cx(styles['switchHelp'])}>
        {help}
      </p>
    </div>
  );
}
