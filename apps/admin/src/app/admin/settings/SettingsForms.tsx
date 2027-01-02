'use client';

import { useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  DIAL_CODE,
  checkOnBlur,
  checkOnChange,
  checkOnSubmit,
  messageOf,
  withServerErrors,
  type AdminSettings,
  type FieldChecks,
  type FieldErrors,
  type MobileMoneySetting,
} from '@djafat/sdk';
import { Icon, Inline, Text } from '@djafat/ui';
import { Alert, Button, Input, Switch } from '@/components/ui-client';
import { useStepUp } from '@/components/StepUp';
import { api } from '@/lib/api';
import { StepUpCancelled } from '@/lib/step-up-flow';
import {
  companyErrors,
  companyForm,
  companyRequest,
  contactsErrors,
  contactsForm,
  contactsRequest,
  merchantNumberWarning,
  mobileMoneyErrors,
  mobileMoneyForm,
  mobileMoneyRequest,
  orderRulesErrors,
  orderRulesForm,
  orderRulesRequest,
  serverProblems,
  type CompanyForm,
  type ContactsForm,
  type MobileMoneyForm,
  type OrderRulesForm,
} from '@/lib/settings';
import styles from './settings.module.css';

interface FormProps {
  readonly onSaved: (next: AdminSettings) => void;
  readonly onCancel: () => void;
}

/**
 * FEAT-030 (SPEC-030-02 R1–R7): one section's form — messages shown when a
 * field is left and gone as soon as it is fixed (FEAT-029), every field
 * checked on « Enregistrer » with the focus on the first faulty one, then the
 * step-up code when the server asks for it (428, `useStepUp`), then saved.
 */
function useSettingsForm<F extends string, V>(
  initial: V,
  fields: readonly F[],
  errorsOf: (values: V) => FieldErrors<F>,
) {
  const [values, setValues] = useState<V>(initial);
  const [checks, setChecks] = useState<FieldChecks<F>>(() => ({}) as FieldChecks<F>);
  const [general, setGeneral] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const withStepUp = useStepUp();
  const rule = (field: F, v: V) => errorsOf(v)[field] ?? null;

  function set<K extends keyof V>(key: K, value: V[K]) {
    const next = { ...values, [key]: value } as V;
    setValues(next);
    setChecks((c) => checkOnChange(c, key as unknown as F, next, rule));
  }

  async function submit(send: (v: V) => Promise<AdminSettings>, onSaved: FormProps['onSaved']) {
    const result = checkOnSubmit(checks, fields, values, rule);
    setChecks(result.checks);
    setGeneral(null);
    if (result.problems.length > 0) {
      setTimeout(
        () => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        0,
      );
      return;
    }
    setBusy(true);
    try {
      onSaved(await withStepUp(() => send(values)));
    } catch (err) {
      if (err instanceof StepUpCancelled) return;
      const refused = serverProblems(err, fields);
      setChecks((c) => withServerErrors(c, refused.fields));
      setGeneral(refused.general);
    } finally {
      setBusy(false);
    }
  }

  return {
    values,
    set,
    form,
    busy,
    general,
    submit,
    blur: (field: F) => setChecks((c) => checkOnBlur(c, field, values, rule)),
    error: (field: F) => (messageOf(checks, field) ? { error: messageOf(checks, field) } : {}),
  };
}

function FormShell({
  form,
  title,
  general,
  busy,
  onSubmit,
  onCancel,
  children,
}: {
  readonly form: RefObject<HTMLFormElement | null>;
  readonly title: string;
  readonly general: string | null;
  readonly busy: boolean;
  readonly onSubmit: () => void;
  readonly onCancel: () => void;
  readonly children: ReactNode;
}) {
  return (
    <form
      ref={form}
      className={styles['form']}
      aria-label={title}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {general && <Alert tone="danger">{general}</Alert>}
      {children}
      <Inline gap="sm">
        <Button type="submit" loading={busy}>
          Enregistrer
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Annuler
        </Button>
      </Inline>
    </form>
  );
}

/** SPEC-030-02 R2–R4: one operator — offered or not, its merchant number (with the warning), fee, cap. */
export function MobileMoneyEditor({
  setting,
  onSaved,
  onCancel,
}: FormProps & { readonly setting: MobileMoneySetting }) {
  const f = useSettingsForm<'merchantNumber' | 'fee' | 'cap', MobileMoneyForm>(
    mobileMoneyForm(setting),
    ['merchantNumber', 'fee', 'cap'],
    mobileMoneyErrors,
  );
  const warning = merchantNumberWarning(setting, f.values);
  return (
    <FormShell
      form={f.form}
      title={`Modifier ${setting.displayName}`}
      general={f.general}
      busy={f.busy}
      onCancel={onCancel}
      onSubmit={() =>
        void f.submit(
          (v) => api.admin.settings.updateMobileMoney(setting.providerCode, mobileMoneyRequest(v)),
          onSaved,
        )
      }
    >
      <Switch
        label="Proposé aux clients"
        checked={f.values.enabled}
        onChange={(e) => f.set('enabled', e.target.checked)}
      />
      <Input
        label="Numéro marchand (reçoit l’argent des clients)"
        type="tel"
        inputMode="tel"
        leadingText={DIAL_CODE}
        value={f.values.merchantNumber}
        onChange={(e) => f.set('merchantNumber', e.target.value)}
        onBlur={() => f.blur('merchantNumber')}
        {...f.error('merchantNumber')}
        {...(warning ? { 'aria-describedby': `${setting.providerCode}-warning` } : {})}
        autoFocus
      />
      {warning && (
        <p id={`${setting.providerCode}-warning`} className={styles['warning']}>
          <Icon name="triangle-alert" size={16} />
          <span>{warning}</span>
        </p>
      )}
      <div className={styles['grid2']}>
        <Input
          label="Frais (%)"
          inputMode="decimal"
          value={f.values.fee}
          onChange={(e) => f.set('fee', e.target.value)}
          onBlur={() => f.blur('fee')}
          {...f.error('fee')}
        />
        <Input
          label="Plafond par paiement (FCFA)"
          inputMode="numeric"
          helpText="Vide : sans plafond."
          value={f.values.cap}
          onChange={(e) => f.set('cap', e.target.value)}
          onBlur={() => f.blur('cap')}
          {...f.error('cap')}
        />
      </div>
    </FormShell>
  );
}

/** SPEC-030-02 R2: DJAFAT's company papers (the certificates have their own buttons). */
export function CompanyEditor({
  settings,
  onSaved,
  onCancel,
}: FormProps & { readonly settings: AdminSettings['company'] }) {
  const f = useSettingsForm<keyof CompanyForm, CompanyForm>(
    companyForm(settings),
    ['legalName', 'address', 'phone', 'email', 'rccmNumber', 'nifNumber'],
    companyErrors,
  );
  const field = (key: keyof CompanyForm, label: string, extra: Record<string, unknown> = {}) => (
    <Input
      label={label}
      value={f.values[key]}
      onChange={(e) => f.set(key, e.target.value)}
      onBlur={() => f.blur(key)}
      {...f.error(key)}
      {...extra}
    />
  );
  return (
    <FormShell
      form={f.form}
      title="Modifier la société"
      general={f.general}
      busy={f.busy}
      onCancel={onCancel}
      onSubmit={() =>
        void f.submit((v) => api.admin.settings.updateCompany(companyRequest(v)), onSaved)
      }
    >
      <div className={styles['grid2']}>
        {field('legalName', 'Raison sociale', { autoFocus: true, maxLength: 120 })}
        {field('address', 'Adresse (facultatif)', { maxLength: 200 })}
        {field('phone', 'Téléphone (facultatif)', {
          type: 'tel',
          inputMode: 'tel',
          leadingText: f.values.phone.trim().startsWith('+') ? undefined : DIAL_CODE,
        })}
        {field('email', 'E-mail (facultatif)', { type: 'email', autoCapitalize: 'none' })}
        {field('rccmNumber', 'Numéro RCCM (facultatif)', { maxLength: 40 })}
        {field('nifNumber', 'Numéro NIF (facultatif)', { maxLength: 40 })}
      </div>
    </FormShell>
  );
}

/** SPEC-030-02 R2: the cash caps of tiers 1 to 3 and the time to pay. */
export function OrderRulesEditor({
  settings,
  onSaved,
  onCancel,
}: FormProps & { readonly settings: AdminSettings['orderRules'] }) {
  const f = useSettingsForm<keyof OrderRulesForm, OrderRulesForm>(
    orderRulesForm(settings),
    ['t1', 't2', 't3', 'minutes'],
    orderRulesErrors,
  );
  const amount = (key: 't1' | 't2' | 't3', label: string, autoFocus = false) => (
    <Input
      label={label}
      inputMode="numeric"
      value={f.values[key]}
      onChange={(e) => f.set(key, e.target.value)}
      onBlur={() => f.blur(key)}
      {...f.error(key)}
      autoFocus={autoFocus}
    />
  );
  return (
    <FormShell
      form={f.form}
      title="Modifier les commandes et le paiement"
      general={f.general}
      busy={f.busy}
      onCancel={onCancel}
      onSubmit={() =>
        void f.submit((v) => api.admin.settings.updateOrderRules(orderRulesRequest(v)), onSaved)
      }
    >
      <div className={styles['grid2']}>
        {amount('t1', 'Espèces, palier 1 — nouveau client (FCFA)', true)}
        {amount('t2', 'Espèces, palier 2 (FCFA)')}
        {amount('t3', 'Espèces, palier 3 (FCFA)')}
        <Input
          label="Délai pour payer une commande (minutes)"
          inputMode="numeric"
          value={f.values.minutes}
          onChange={(e) => f.set('minutes', e.target.value)}
          onBlur={() => f.blur('minutes')}
          {...f.error('minutes')}
        />
      </div>
    </FormShell>
  );
}

/** SPEC-030-02 R2: the contacts shown to customers. */
export function ContactsEditor({
  settings,
  onSaved,
  onCancel,
}: FormProps & { readonly settings: AdminSettings['contacts'] }) {
  const f = useSettingsForm<keyof ContactsForm, ContactsForm>(
    contactsForm(settings),
    ['whatsappOrderNumber', 'callNumber', 'supportEmail'],
    contactsErrors,
  );
  const phone = (key: 'whatsappOrderNumber' | 'callNumber', label: string, autoFocus = false) => (
    <Input
      label={label}
      type="tel"
      inputMode="tel"
      {...(f.values[key].trim().startsWith('+') ? {} : { leadingText: DIAL_CODE })}
      value={f.values[key]}
      onChange={(e) => f.set(key, e.target.value)}
      onBlur={() => f.blur(key)}
      {...f.error(key)}
      autoFocus={autoFocus}
    />
  );
  return (
    <FormShell
      form={f.form}
      title="Modifier les contacts"
      general={f.general}
      busy={f.busy}
      onCancel={onCancel}
      onSubmit={() =>
        void f.submit((v) => api.admin.settings.updateContacts(contactsRequest(v)), onSaved)
      }
    >
      <div className={styles['grid2']}>
        {phone('whatsappOrderNumber', 'WhatsApp — commandes et aide (facultatif)', true)}
        {phone('callNumber', 'Téléphone — appels (facultatif)')}
        <Input
          label="E-mail du support (facultatif)"
          type="email"
          autoCapitalize="none"
          value={f.values.supportEmail}
          onChange={(e) => f.set('supportEmail', e.target.value)}
          onBlur={() => f.blur('supportEmail')}
          {...f.error('supportEmail')}
        />
      </div>
      <ContactsNote />
    </FormShell>
  );
}

/** SPEC-030-04 R5: where the contacts show, and what an empty one means. */
export function ContactsNote() {
  return (
    <Text size="small" tone="secondary">
      Le site et les applications des livreurs et des restaurants montrent ces contacts. Un champ
      vide garde le contact prévu à l’installation. Le numéro WhatsApp reçoit aussi les commandes
      envoyées par message.
    </Text>
  );
}

/** Spacing helper so a section reads as a list of label → value. */
export function Definitions({ rows }: { readonly rows: ReadonlyArray<readonly [string, string]> }) {
  return (
    <dl className={styles['kv']}>
      {rows.map(([label, value]) => (
        <div key={label} className={styles['kvRow']}>
          <dt>{label}</dt>
          <dd className={value === 'à renseigner' || value === '—' ? styles['muted'] : undefined}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
