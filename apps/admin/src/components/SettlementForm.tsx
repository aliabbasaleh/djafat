'use client';

import { useRef, useState } from 'react';
import {
  SUMMARY_MIN_FIELDS,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  problemsTitle,
  type FieldChecks,
  type Settlement,
} from '@djafat/sdk';
import { Stack, Text } from '@djafat/ui';
import { AdaptiveDialog, Alert, Button, ErrorSummary, Input, Select } from '@/components/ui-client';
import { useStepUp } from '@/components/StepUp';
import { api } from '@/lib/api';
import { RECEIPT_PROVIDERS } from '@/lib/receipts';
import { adminRefusal } from '@/lib/refusals';
import {
  NO_STATEMENT,
  SETTLEMENT_FIELDS,
  netWords,
  settlementFieldError,
  settlementInput,
  type SettlementField,
  type SettlementFormValues,
} from '@/lib/settlements';
import { StepUpCancelled } from '@/lib/step-up-flow';
import styles from './ReceiptForm.module.css';

const LABELS: Record<SettlementField, string> = {
  provider: 'Opérateur',
  from: 'Du',
  to: 'Au',
  gross: 'Encaissé par l’opérateur (FCFA)',
  fees: 'Frais gardés par l’opérateur (FCFA)',
  expected: 'Net attendu par DJAFAT (FCFA, facultatif)',
  reference: 'Référence du relevé (facultatif)',
};

/**
 * FEAT-051 (SPEC-051-08, F-35): « Saisir un relevé » — the operator, the period, what it received
 * and kept; the net is worked out, never typed. The server asks for the second factor. The same key
 * is sent again while nothing is changed: a cut connection never records a statement twice.
 */
export function SettlementForm({
  waiting,
  onClose,
  onRecorded,
}: {
  /** What the ledger waits for from every operator, in words; null when it is not known. */
  readonly waiting: string | null;
  readonly onClose: () => void;
  readonly onRecorded: (settlement: Settlement) => void;
}) {
  const withStepUp = useStepUp();
  const [values, setValues] = useState<SettlementFormValues>(NO_STATEMENT);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [checks, setChecks] = useState<FieldChecks<SettlementField>>({});
  const [problems, setProblems] = useState<readonly SettlementField[]>([]);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const focus = (field: SettlementField) =>
    form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
  const rule = (field: SettlementField, v: SettlementFormValues) =>
    settlementFieldError(field, v, Date.now());

  function change(field: SettlementField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setKey(crypto.randomUUID()); // another statement
    setChecks((c) => checkOnChange(c, field, next, rule));
  }

  async function submit() {
    if (busy) return;
    setFailure(null);
    const result = checkOnSubmit(checks, SETTLEMENT_FIELDS, values, rule);
    setChecks(result.checks);
    setProblems(result.problems);
    if (result.problems.length > 0) {
      focus(result.problems[0]!);
      return;
    }
    setBusy(true);
    try {
      const { settlement } = await withStepUp(() =>
        api.admin.finance.recordSettlement(key, settlementInput(values)),
      );
      onRecorded(settlement);
    } catch (err) {
      setBusy(false);
      if (err instanceof StepUpCancelled) return;
      setFailure(
        adminRefusal(err, 'Le relevé n’a pas pu être enregistré : réessayez.', {
          FORBIDDEN: 'Votre compte ne peut pas enregistrer de relevé.',
        }),
      );
    }
  }

  const fieldProps = (field: SettlementField) => ({
    label: LABELS[field],
    name: field,
    value: values[field],
    error: messageOf(checks, field),
    onBlur: () => setChecks((c) => checkOnBlur(c, field, values, rule)),
  });
  const shownProblems = problems.filter((f) => messageOf(checks, f));

  return (
    <AdaptiveDialog
      open
      onClose={() => {
        if (!busy) onClose();
      }}
      title="Saisir un relevé"
      footer={
        <div className={styles['actions']}>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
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
            {...fieldProps('from')}
            type="date"
            onChange={(e) => change('from', e.target.value)}
          />
          <Input {...fieldProps('to')} type="date" onChange={(e) => change('to', e.target.value)} />
          <Input
            {...fieldProps('gross')}
            inputMode="numeric"
            autoComplete="off"
            onChange={(e) => change('gross', e.target.value)}
          />
          <Input
            {...fieldProps('fees')}
            inputMode="numeric"
            autoComplete="off"
            helpText="0 si l’opérateur n’a rien gardé."
            onChange={(e) => change('fees', e.target.value)}
          />
          <Text aria-live="polite">
            Net versé à DJAFAT : <strong>{netWords(values)}</strong>
          </Text>
          <Input
            {...fieldProps('expected')}
            inputMode="numeric"
            autoComplete="off"
            helpText={`S’il n’est pas égal au net, le relevé est marqué « Écart à vérifier ».${
              waiting ? ` Le grand livre attend ${waiting}, tous opérateurs ensemble.` : ''
            }`}
            onChange={(e) => change('expected', e.target.value)}
          />
          <Input
            {...fieldProps('reference')}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => change('reference', e.target.value)}
          />
        </Stack>
      </form>
    </AdaptiveDialog>
  );
}
