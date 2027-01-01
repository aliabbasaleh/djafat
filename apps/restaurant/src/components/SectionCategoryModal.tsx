'use client';

import { useEffect, useState } from 'react';
import type { ManagementCategory } from '@djafat/sdk';
import { Stack, Text } from '@djafat/ui';
import { Alert, Button, Modal } from '@/components/ui-client';
import { CategorySelect } from '@/components/CategorySelect';
import { errorText } from '@/lib/application';
import type { DishCategory } from '@/lib/dish-category';

/**
 * FEAT-052 (SPEC-052-01 R3): a section the restaurant named before DJAFAT's list (« Nos braises »)
 * takes its category — all its dishes at once, and its icon with it.
 */
export function SectionCategoryModal({
  section,
  categories,
  onClose,
  onSubmit,
}: {
  /** null: closed. */
  readonly section: ManagementCategory | null;
  readonly categories: readonly DishCategory[];
  readonly onClose: () => void;
  readonly onSubmit: (section: ManagementCategory, value: string) => Promise<void>;
}) {
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue('');
    setProblem(null);
    setFailure(null);
  }, [section]);

  async function submit() {
    if (!section || saving) return;
    if (!value) {
      setProblem('Choisissez une catégorie.');
      return;
    }
    setSaving(true);
    setFailure(null);
    try {
      await onSubmit(section, value);
      onClose();
    } catch (err) {
      setFailure(errorText(err, 'L’enregistrement n’a pas abouti. Réessayez.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={section !== null} onClose={onClose} title={section ? `« ${section.name} »` : ''}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Stack gap="md">
          <Text tone="secondary">
            Choisissez la catégorie de ces plats : vos clients la verront avec son icône et la
            trouveront dans leurs filtres.
          </Text>
          {failure && <Alert tone="danger">{failure}</Alert>}
          <CategorySelect
            value={value}
            categories={categories.filter((category) => category.group !== 'mine')}
            onChange={(next) => {
              setValue(next);
              setProblem(null);
            }}
            error={problem}
          />
          <Button type="submit" loading={saving} fullWidth>
            Enregistrer
          </Button>
        </Stack>
      </form>
    </Modal>
  );
}
