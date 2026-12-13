'use client';

import { useRef, useState } from 'react';
import {
  DIAL_CODE,
  SUMMARY_MIN_FIELDS,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  problemsTitle,
  withServerErrors,
  type FieldChecks,
} from '@djafat/sdk';
import { Stack } from '@djafat/ui';
import { AdaptiveDialog, Alert, Button, ErrorSummary, Input, Select } from '@/components/ui-client';
import { api } from '@/lib/api';
import {
  RECEIPT_FIELDS,
  RECEIPT_PROVIDERS,
  ndjamenaNowInput,
  receiptFieldError,
  receiptInput,
  recordError,
  recordedMessage,
  type ReceiptField,
  type ReceiptFormValues,
} from '@/lib/receipts';
import styles from './ReceiptForm.module.css';

const LABELS: Record<ReceiptField, string> = {
  provider: 'Opérateur',
  reference: 'N° de transaction',
  amount: 'Montant (FCFA)',
  sender: 'Envoyé par',
  receivedAt: 'Reçu le',
};

interface ReceiptFormProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** Recorded: the sentence to show above the list (SPEC-035-01 R5). */
  readonly onRecorded: (message: string) => void;
  /** FEAT-036 (SPEC-036-02 R3): what is already known (an SMS put aside: its operator, its time). */
  readonly initial?: Partial<ReceiptFormValues> | undefined;
}

const blank = (): ReceiptFormValues => ({
  provider: '',
  reference: '',
  amount: '',
  sender: '',
  receivedAt: ndjamenaNowInput(Date.now()),
});

/**
 * FEAT-035 (SPEC-035-01): « Saisir un reçu » — five fields checked while they are typed
 * (FEAT-029's moments), sent once, the server's refusals said in French under their field.
 */
export function ReceiptForm({ open, onClose, onRecorded, initial }: ReceiptFormProps) {
  // Mounted again (a new `key`) for each SMS, so `initial` is read once.
  const [values, setValues] = useState<ReceiptFormValues>(() => ({ ...blank(), ...initial }));
  const [checks, setChecks] = useState<FieldChecks<ReceiptField>>({});
  const [problems, setProblems] = useState<readonly ReceiptField[]>([]);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const focus = (field: ReceiptField) =>
    form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();

  const rule = (field: ReceiptField, v: ReceiptFormValues) =>
    receiptFieldError(field, v, Date.now());

  function change(field: ReceiptField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setChecks((c) => checkOnChange(c, field, next, rule));
  }

  function close() {
    if (busy) return;
    setValues(blank());
    setChecks({});
    setProblems([]);
    setFailure(null);
    onClose();
  }

  async function submit() {
    if (busy) return;
    setFailure(null);
    const result = checkOnSubmit(checks, RECEIPT_FIELDS, values, rule);
    setChecks(result.checks);
    setProblems(result.problems);
    if (result.problems.length > 0) {
      focus(result.problems[0]!);
      return;
    }
    setBusy(true);
    try {
      const recorded = await api.admin.receipts.record(receiptInput(values));
      setBusy(false);
      setValues(blank());
      setChecks({});
      setProblems([]);
      onRecorded(recordedMessage(recorded));
    } catch (err) {
      setBusy(false);
      const refusal = recordError(err);
      if (refusal.field) {
        setChecks((c) => withServerErrors(c, { [refusal.field as ReceiptField]: refusal.message }));
        focus(refusal.field);
      } else {
        setFailure(refusal.message);
      }
    }
  }

  const fieldProps = (field: ReceiptField) => ({
    label: LABELS[field],
    name: field,
    value: values[field],
    error: messageOf(checks, field),
    onBlur: () => setChecks((c) => checkOnBlur(c, field, values, rule)),
  });

  const shownProblems = problems.filter((f) => messageOf(checks, f));

  return (
    <AdaptiveDialog
      open={open}
      onClose={close}
      title="Saisir un reçu"
      footer={
        <div className={styles['actions']}>
          <Button variant="secondary" onClick={close} disabled={busy}>
            Annuler
          </Button>
          <Button onClick={() => void submit()} loading={busy}>
            Enregistrer
          </Button>
        </div>
      }
    >
      <form
        ref={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Stack gap="md">
          {shownProblems.length >= SUMMARY_MIN_FIELDS ? (
            <ErrorSummary
              title={problemsTitle(shownProblems.length)}
              items={shownProblems.map((f) => ({
                key: f,
                message: messageOf(checks, f) ?? '',
                onSelect: () => focus(f),
              }))}
            />
          ) : null}
          {failure ? <Alert tone="danger">{failure}</Alert> : null}
          <Select {...fieldProps('provider')} onChange={(e) => change('provider', e.target.value)}>
            <option value="">Choisir…</option>
            {RECEIPT_PROVIDERS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </Select>
          <Input
            {...fieldProps('reference')}
            autoComplete="off"
            spellCheck={false}
            helpText="Le numéro donné par le SMS de l’opérateur."
            onChange={(e) => change('reference', e.target.value)}
          />
          <Input
            {...fieldProps('amount')}
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => change('amount', e.target.value)}
          />
          <Input
            {...fieldProps('sender')}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            leadingText={DIAL_CODE}
            onChange={(e) => change('sender', e.target.value)}
          />
          <Input
            {...fieldProps('receivedAt')}
            type="datetime-local"
            helpText="Heure de N’Djamena."
            onChange={(e) => change('receivedAt', e.target.value)}
          />
        </Stack>
      </form>
    </AdaptiveDialog>
  );
}
