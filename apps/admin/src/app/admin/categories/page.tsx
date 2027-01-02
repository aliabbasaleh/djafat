'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, CATEGORY_GROUPS, type AdminCategoryType } from '@djafat/sdk';
import {
  Badge,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  SearchInput,
  Skeleton,
  Stack,
  Text,
  cx,
} from '@djafat/ui';
import { CategoryIcon } from '@djafat/ui/category-icon';
import { Alert, Button, Input, Modal, Select } from '@/components/ui-client';
import { CategoryIconPicker } from '@/components/CategoryIconPicker';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import {
  categoryForm,
  categoryInput,
  categoryProblems,
  categoryRows,
  usedByText,
  type CategoryForm,
} from '@/lib/categories';
import { adminRefusal } from '@/lib/refusals';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/** The dialog: a new category, or the one being changed. */
interface Editing {
  readonly category: AdminCategoryType | null;
}

/**
 * FEAT-052 (SPEC-052-01 R6): « Catégories » — the list every restaurant chooses from for its dishes,
 * each category with its icon, by group. Add, change the name or the icon, hide or offer again; never
 * delete (menus point to it).
 */
export default function CategoriesPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [categories, setCategories] = useState<readonly AdminCategoryType[]>([]);
  const [typed, setTyped] = useState('');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setCategories(await api.admin.categoryTypes.list());
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      setState('error');
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle(category: AdminCategoryType) {
    setBusy(category.key);
    setMessage(null);
    try {
      await api.admin.categoryTypes.update(category.key, { active: !category.active });
      setMessage({
        tone: 'success',
        text: category.active
          ? `« ${category.label} » n’est plus proposée ; les menus qui l’utilisent la gardent.`
          : `« ${category.label} » est de nouveau proposée.`,
      });
      await load();
    } catch (err) {
      setMessage({ tone: 'danger', text: adminRefusal(err, 'Rien n’a changé : réessayez.') });
    } finally {
      setBusy(null);
    }
  }

  async function save(form: CategoryForm) {
    const input = categoryInput(form);
    if (!input) return;
    const category = editing?.category ?? null;
    if (category) await api.admin.categoryTypes.update(category.key, input);
    else await api.admin.categoryTypes.create(input);
    setMessage({
      tone: 'success',
      text: category
        ? `« ${input.label} » est à jour, dans les menus aussi.`
        : `« ${input.label} » est ajoutée : les restaurants peuvent la choisir.`,
    });
    setEditing(null);
    await load();
  }

  const groups = categoryRows(categories, typed);

  return (
    <Stack gap="lg">
      <div className={cx(styles['head'])}>
        <Heading level={1}>Catégories</Heading>
        <Button onClick={() => setEditing({ category: null })}>
          <Icon name="plus" size={16} />
          Ajouter une catégorie
        </Button>
      </div>
      <Text tone="secondary">
        La liste où chaque restaurant choisit la catégorie de ses plats. Les clients la voient avec
        son icône et filtrent avec elle. Une catégorie ne se supprime jamais : masquée, elle n’est
        plus proposée, mais les menus qui l’utilisent la gardent.
      </Text>
      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      {state === 'loading' && (
        <Stack gap="sm" aria-busy="true" aria-label="Chargement des catégories">
          <Skeleton height={48} />
          <Skeleton height={320} radius="8px" />
        </Stack>
      )}
      {state === 'error' && (
        <ErrorState
          title="Impossible de charger les catégories"
          action={<Button onClick={() => void load()}>Réessayer</Button>}
        />
      )}

      {state === 'ready' && (
        <>
          <SearchInput
            label="Chercher une catégorie"
            placeholder="Chercher une catégorie"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={cx(styles['search'])}
          />
          {groups.length === 0 && (
            <EmptyState
              icon={<Icon name="tag" size={24} />}
              title={`Aucune catégorie pour « ${typed.trim()} »`}
              message="Essayez un autre mot, ou ajoutez-la."
            />
          )}
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`group-${group.key}`}>
              <Stack gap="sm">
                <Heading level={2} size="h3" id={`group-${group.key}`}>
                  {group.label} ({group.categories.length})
                </Heading>
                <ul className={cx(styles['grid'])}>
                  {group.categories.map((category) => (
                    <li
                      key={category.key}
                      className={cx(styles['card'], !category.active && styles['hidden'])}
                    >
                      <span className={cx(styles['drawing'])}>
                        <CategoryIcon icon={category.icon} size={24} />
                      </span>
                      <div className={cx(styles['text'])}>
                        <span className={cx(styles['name'])}>{category.label}</span>
                        <span className={cx(styles['used'])}>
                          {usedByText(category.restaurantCount)}
                        </span>
                        {!category.active && <Badge tone="neutral">Masquée</Badge>}
                      </div>
                      <div className={cx(styles['actions'])}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditing({ category })}
                          aria-label={`Modifier ${category.label}`}
                        >
                          Modifier
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy !== null}
                          onClick={() => void toggle(category)}
                          aria-label={`${category.active ? 'Masquer' : 'Proposer'} ${category.label}`}
                        >
                          {category.active ? 'Masquer' : 'Proposer'}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Stack>
            </section>
          ))}
        </>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.category ? `Modifier « ${editing.category.label} »` : 'Nouvelle catégorie'}
        className={cx(styles['dialog'])}
      >
        {editing && <CategoryDialogForm category={editing.category} onSave={save} />}
      </Modal>
    </Stack>
  );
}

/** The name, the group and the icon, with what the customers will see. */
function CategoryDialogForm({
  category,
  onSave,
}: {
  readonly category: AdminCategoryType | null;
  readonly onSave: (form: CategoryForm) => Promise<void>;
}) {
  const [form, setForm] = useState(() => categoryForm(category));
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const problems = categoryProblems(form);

  async function submit() {
    setChecked(true);
    setFailure(null);
    if (problems.label || problems.icon || saving) return;
    setSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setFailure(adminRefusal(err, 'L’enregistrement n’a pas abouti : réessayez.'));
      setSaving(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <Stack gap="md">
        {failure && <Alert tone="danger">{failure}</Alert>}
        <div className={cx(styles['fields'])}>
          <Input
            label="Nom"
            value={form.label}
            maxLength={40}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
            {...(checked && problems.label ? { error: problems.label } : {})}
          />
          <Select
            label="Groupe"
            value={form.group}
            onChange={(e) => {
              const group = CATEGORY_GROUPS.find((g) => g.key === e.target.value);
              if (group) setForm({ ...form, group: group.key });
            }}
          >
            {CATEGORY_GROUPS.map((group) => (
              <option key={group.key} value={group.key}>
                {group.label}
              </option>
            ))}
          </Select>
        </div>
        <CategoryIconPicker
          value={form.icon}
          onChange={(icon) => setForm({ ...form, icon })}
          error={checked ? problems.icon : null}
        />
        <Button type="submit" loading={saving} fullWidth>
          Enregistrer
        </Button>
      </Stack>
    </form>
  );
}
