'use client';

import { useRef, useState } from 'react';
import {
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  withServerErrors,
  type FieldChecks,
  type RegisteredSmsGateway,
} from '@djafat/sdk';
import { Stack, Text, cx } from '@djafat/ui';
import { AdaptiveDialog, Alert, Button, Checkbox, Input, Select } from '@/components/ui-client';
import { api, apiBaseUrl } from '@/lib/api';
import {
  PHONE_FIELDS,
  PHONE_PROVIDERS,
  SECRET_CONFIRM,
  SECRET_WARNING,
  phoneFieldError,
  registerError,
  setupLines,
  type PhoneField,
  type PhoneFormValues,
} from '@/lib/sms-gateways';
import styles from './PhonesTab.module.css';

interface AddPhoneDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  /** The phone was added (its secret already shown and noted). */
  readonly onAdded: (label: string) => void;
}

const BLANK: PhoneFormValues = { provider: '', label: '' };

/**
 * FEAT-036 (SPEC-036-01): « Ajouter un téléphone » — the operator and a name, then, once, what the
 * forwarding app needs (id, secret, address, signing), each with « Copier ». The panel only closes
 * once « J'ai noté le secret » is ticked; the secret lives in this component's state and nowhere
 * else, and is dropped when it closes.
 */
export function AddPhoneDialog({ open, onClose, onAdded }: AddPhoneDialogProps) {
  const [values, setValues] = useState<PhoneFormValues>(BLANK);
  const [checks, setChecks] = useState<FieldChecks<PhoneField>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [added, setAdded] = useState<RegisteredSmsGateway | null>(null);
  const [noted, setNoted] = useState(false);
  const [mustNote, setMustNote] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const focus = (field: PhoneField) =>
    form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();

  function reset() {
    setValues(BLANK);
    setChecks({});
    setFailure(null);
    setAdded(null);
    setNoted(false);
    setMustNote(false);
    setCopied(null);
  }

  function close() {
    if (busy) return;
    if (added) {
      // SPEC-036-01 R3: the secret is never shown again — no closing before it is noted.
      if (!noted) {
        setMustNote(true);
        return;
      }
      const label = added.label;
      reset();
      onAdded(label);
      return;
    }
    reset();
    onClose();
  }

  function change(field: PhoneField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setChecks((c) => checkOnChange(c, field, next, phoneFieldError));
  }

  async function submit() {
    if (busy) return;
    setFailure(null);
    const result = checkOnSubmit(checks, PHONE_FIELDS, values, phoneFieldError);
    setChecks(result.checks);
    if (result.problems.length > 0) {
      focus(result.problems[0]!);
      return;
    }
    setBusy(true);
    try {
      const phone = await api.admin.smsGateways.register({
        providerCode: values.provider,
        label: values.label.trim(),
      });
      setAdded(phone);
    } catch (err) {
      const refusal = registerError(err);
      if (refusal.field) {
        setChecks((c) => withServerErrors(c, { [refusal.field as PhoneField]: refusal.message }));
        focus(refusal.field);
      } else {
        setFailure(refusal.message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setCopied(null);
    }
  }

  const fieldProps = (field: PhoneField) => ({
    name: field,
    value: values[field],
    error: messageOf(checks, field),
    onBlur: () => setChecks((c) => checkOnBlur(c, field, values, phoneFieldError)),
  });

  if (added) {
    const lines = setupLines(apiBaseUrl, window.location.origin, added.id, added.secret);
    return (
      <AdaptiveDialog
        open={open}
        onClose={close}
        title="Réglages du téléphone"
        footer={
          <div className={cx(styles['actions'])}>
            <Button onClick={close} disabled={!noted}>
              Terminer
            </Button>
          </div>
        }
      >
        <Stack gap="md">
          <Alert tone="warning" title={SECRET_WARNING}>
            Mettez ces réglages dans l’application de transfert de SMS de « {added.label} ». DJAFAT
            ne pourra plus jamais afficher ce secret.
          </Alert>
          <dl className={cx(styles['setup'])}>
            {lines.map((line) => (
              <div key={line.label} className={cx(styles['setupLine'])}>
                <dt>{line.label}</dt>
                <dd>
                  {line.code ? (
                    <code className={cx(styles['code'])}>{line.value}</code>
                  ) : (
                    <Text size="small">{line.value}</Text>
                  )}
                  {line.code ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => void copy(line.label, line.value)}
                    >
                      {copied === line.label ? 'Copié' : 'Copier'}
                    </Button>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
          <div aria-live="polite" className={cx(styles['visuallyQuiet'])}>
            {copied ? `${copied} copié.` : ''}
          </div>
          <Checkbox
            label={SECRET_CONFIRM}
            checked={noted}
            onChange={(e) => {
              setNoted(e.target.checked);
              if (e.target.checked) setMustNote(false);
            }}
          />
          {mustNote ? (
            <Alert tone="danger">
              Cochez « {SECRET_CONFIRM} » avant de fermer : il ne sera plus affiché.
            </Alert>
          ) : null}
        </Stack>
      </AdaptiveDialog>
    );
  }

  return (
    <AdaptiveDialog
      open={open}
      onClose={close}
      title="Ajouter un téléphone"
      footer={
        <div className={cx(styles['actions'])}>
          <Button variant="secondary" onClick={close} disabled={busy}>
            Annuler
          </Button>
          <Button onClick={() => void submit()} loading={busy}>
            Ajouter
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
          {failure ? <Alert tone="danger">{failure}</Alert> : null}
          <Select
            {...fieldProps('provider')}
            label="Opérateur"
            helpText="Le portefeuille dont ce téléphone reçoit les SMS."
            onChange={(e) => change('provider', e.target.value)}
          >
            <option value="">Choisir…</option>
            {PHONE_PROVIDERS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.label}
              </option>
            ))}
          </Select>
          <Input
            {...fieldProps('label')}
            label="Nom du téléphone"
            autoComplete="off"
            helpText="Pour le reconnaître dans la liste, par exemple « Téléphone Airtel 1 »."
            onChange={(e) => change('label', e.target.value)}
          />
        </Stack>
      </form>
    </AdaptiveDialog>
  );
}
