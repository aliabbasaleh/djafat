'use client';

import { Text } from '@djafat/ui';
import { AdaptiveDialog, Button } from '@/components/ui-client';
import { pauseQuestion } from '@/lib/pause';

/** FEAT-032 (SPEC-032-04 R2): the question before a pause — « Mettre en pause » or « Annuler ». */
export function PauseQuestion({
  open,
  name,
  busy,
  onConfirm,
  onCancel,
}: {
  readonly open: boolean;
  readonly name: string;
  readonly busy: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}) {
  const question = pauseQuestion(name);
  return (
    <AdaptiveDialog
      open={open}
      onClose={onCancel}
      title={question.title}
      footer={
        <>
          <Button size="lg" loading={busy} onClick={onConfirm}>
            Mettre en pause
          </Button>
          <Button size="lg" variant="ghost" disabled={busy} onClick={onCancel}>
            Annuler
          </Button>
        </>
      }
    >
      <Text tone="secondary">{question.text}</Text>
    </AdaptiveDialog>
  );
}

/** FEAT-032 (SPEC-032-04 R4): « Toujours en pause » — « Rouvrir maintenant » or « Rester en pause » (Échap too). */
export function PauseReminder({
  open,
  title,
  text,
  busy,
  onReopen,
  onStay,
}: {
  readonly open: boolean;
  readonly title: string;
  readonly text: string;
  readonly busy: boolean;
  readonly onReopen: () => void;
  readonly onStay: () => void;
}) {
  return (
    <AdaptiveDialog
      open={open}
      onClose={onStay}
      title={title}
      footer={
        <>
          <Button size="lg" loading={busy} onClick={onReopen}>
            Rouvrir maintenant
          </Button>
          <Button size="lg" variant="secondary" disabled={busy} onClick={onStay}>
            Rester en pause
          </Button>
        </>
      }
    >
      <Text tone="secondary">{text}</Text>
    </AdaptiveDialog>
  );
}
