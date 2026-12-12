'use client';

import { useEffect, useRef, useState } from 'react';
import {
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  type FieldChecks,
  type RestaurantOrderSummary,
} from '@djafat/sdk';
import { Icon, cx } from '@djafat/ui';
import { AdaptiveDialog, Button, Textarea } from '@/components/ui-client';
import {
  REFUSAL_FIELDS,
  REFUSAL_REASONS,
  type RefusalField,
  refusalProblem,
  refusalReason,
  refusalTitle,
  type RefusalValues,
} from '@/lib/board';
import styles from './RefuseDialog.module.css';

const EMPTY: RefusalValues = { choice: null, other: '' };

/**
 * FEAT-032 (SPEC-032-03): refusing an order — four reasons, « Autre » with a text, one required. The messages
 * follow the FEAT-029 rule (`form-checks`); nothing is sent while one remains.
 */
export function RefuseDialog({
  order,
  onClose,
  onRefuse,
}: {
  /** The order being refused; null closes the dialog. */
  readonly order: RestaurantOrderSummary | null;
  readonly onClose: () => void;
  readonly onRefuse: (reason: string) => Promise<void>;
}) {
  const [values, setValues] = useState<RefusalValues>(EMPTY);
  const [checks, setChecks] = useState<FieldChecks<RefusalField>>({});
  const [busy, setBusy] = useState(false);
  const firstReason = useRef<HTMLInputElement | null>(null);
  const orderId = order?.id ?? null;

  useEffect(() => {
    setValues(EMPTY);
    setChecks({});
  }, [orderId]);

  function change(next: RefusalValues, field: RefusalField) {
    setValues(next);
    setChecks((current) => checkOnChange(current, field, next, refusalProblem));
  }

  async function submit() {
    const result = checkOnSubmit(checks, REFUSAL_FIELDS, values, refusalProblem);
    setChecks(result.checks);
    if (result.problems[0] === 'choice') {
      firstReason.current?.focus();
      return;
    }
    if (result.problems[0] === 'other') {
      document.querySelector<HTMLTextAreaElement>('textarea[name="refusal-other"]')?.focus();
      return;
    }
    const reason = refusalReason(values);
    if (!reason) return;
    setBusy(true);
    try {
      await onRefuse(reason);
    } finally {
      setBusy(false);
    }
  }

  const choiceError = messageOf(checks, 'choice');
  const otherError = messageOf(checks, 'other');

  return (
    <AdaptiveDialog
      open={order !== null}
      onClose={onClose}
      title={order ? refusalTitle(order.code) : 'Refuser la commande'}
      footer={
        <>
          <Button size="lg" variant="danger" loading={busy} onClick={() => void submit()}>
            Refuser la commande
          </Button>
          <Button size="lg" variant="ghost" disabled={busy} onClick={onClose}>
            Annuler
          </Button>
        </>
      }
    >
      <fieldset
        className={cx(styles['reasons'])}
        aria-describedby={choiceError ? 'refuse-choice-error' : undefined}
        aria-invalid={choiceError ? true : undefined}
      >
        <legend className={cx(styles['legend'])}>Choisissez la raison du refus.</legend>
        {REFUSAL_REASONS.map((reason, index) => (
          <label
            key={reason}
            className={cx(styles['reason'], values.choice === reason && styles['chosen'])}
          >
            <input
              ref={index === 0 ? firstReason : undefined}
              type="radio"
              name="refusal-reason"
              value={reason}
              checked={values.choice === reason}
              onChange={() => change({ ...values, choice: reason }, 'choice')}
            />
            <span>{reason}</span>
          </label>
        ))}
        {choiceError && (
          <p id="refuse-choice-error" className={cx(styles['error'])}>
            <Icon name="circle-alert" size={16} />
            {choiceError}
          </p>
        )}
      </fieldset>
      {values.choice === 'Autre' && (
        <Textarea
          name="refusal-other"
          label="Précisez la raison"
          rows={3}
          value={values.other}
          onChange={(e) => change({ ...values, other: e.target.value }, 'other')}
          onBlur={() =>
            setChecks((current) => checkOnBlur(current, 'other', values, refusalProblem))
          }
          {...(otherError ? { error: otherError } : {})}
        />
      )}
    </AdaptiveDialog>
  );
}
