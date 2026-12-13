'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type SmsAside, type SmsGateway } from '@djafat/sdk';
import {
  Badge,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  Skeleton,
  Stack,
  Text,
  cx,
} from '@djafat/ui';
import { AddPhoneDialog } from '@/components/AddPhoneDialog';
import { DataTable } from '@/components/DataTable';
import { ReceiptForm } from '@/components/ReceiptForm';
import { Alert, Button } from '@/components/ui-client';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import type { ReceiptFormValues } from '@/lib/receipts';
import {
  ASIDE_EMPTY,
  ASIDE_NOTE,
  PHONES_EMPTY,
  asideRow,
  phoneRow,
  receiptPrefill,
} from '@/lib/sms-gateways';
import styles from './PhonesTab.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * FEAT-036 (SPEC-036-01, SPEC-036-02): the « Téléphones SMS » tab of the Finance page — the
 * merchant phones that forward the operators' SMS (FEAT-016), « Ajouter un téléphone », and the
 * SMS the server put aside, each with « Saisir un reçu ».
 */
export function PhonesTab() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [phones, setPhones] = useState<readonly SmsGateway[]>([]);
  const [aside, setAside] = useState<readonly SmsAside[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // One receipt form per SMS: a new `key` reads its starting values (SPEC-036-02 R3).
  const [receipt, setReceipt] = useState<{
    key: number;
    initial: Partial<ReceiptFormValues>;
  } | null>(null);

  const load = useCallback(async () => {
    setState((s) => (s === 'ready' ? s : 'loading'));
    try {
      const [list, review] = await Promise.all([
        api.admin.smsGateways.list(),
        api.admin.smsGateways.review(),
      ]);
      setPhones(list);
      setAside(review);
      setNow(Date.now());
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

  if (state === 'loading') {
    return (
      <Stack gap="sm" aria-busy="true" aria-label="Chargement des téléphones">
        <Skeleton height={40} />
        <Skeleton height={160} radius="8px" />
      </Stack>
    );
  }
  if (state === 'error') {
    return (
      <ErrorState
        title="Impossible de charger les téléphones"
        action={<Button onClick={() => void load()}>Réessayer</Button>}
      />
    );
  }

  const rows = phones.map((p) => phoneRow(p, now));
  const smsRows = aside.map((s) => ({ sms: s, row: asideRow(s, phones, now) }));

  return (
    <Stack gap="lg">
      <div aria-live="polite">{notice ? <Alert tone="success">{notice}</Alert> : null}</div>

      <section aria-labelledby="phones-title" className={cx(styles['section'])}>
        <div className={cx(styles['head'])}>
          <Heading level={2} id="phones-title">
            Téléphones
          </Heading>
          <Button
            onClick={() => {
              setNotice(null);
              setAdding(true);
            }}
          >
            <Icon name="plus" size={20} /> Ajouter un téléphone
          </Button>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<Icon name="smartphone" size={24} />} title={PHONES_EMPTY} />
        ) : (
          <DataTable
            keyFor={(r) => r.id}
            rows={rows}
            columns={[
              { header: 'Nom', render: (r) => <strong>{r.name}</strong> },
              { header: 'Opérateur', render: (r) => r.operator },
              { header: 'Dernier signe', render: (r) => r.lastSeen },
              { header: 'État', render: (r) => <Badge tone={r.badge.tone}>{r.badge.text}</Badge> },
            ]}
          />
        )}
      </section>

      <section aria-labelledby="aside-title" className={cx(styles['section'])}>
        <Heading level={2} id="aside-title">
          SMS mis de côté{smsRows.length > 0 ? ` (${smsRows.length})` : ''}
        </Heading>
        <Text size="small" tone="secondary">
          {ASIDE_NOTE}
        </Text>
        {smsRows.length === 0 ? (
          <EmptyState icon={<Icon name="circle-check" size={24} />} title={ASIDE_EMPTY} />
        ) : (
          <ul className={cx(styles['smsList'])}>
            {smsRows.map(({ sms, row }) => (
              <li key={row.id} className={cx(styles['sms'])}>
                <div className={cx(styles['smsHead'])}>
                  <Badge tone={row.reason === 'Solde incohérent' ? 'danger' : 'warning'}>
                    {row.reason}
                  </Badge>
                  <Text size="small" tone="secondary">
                    {row.when} · {row.phone} · de {row.sender}
                  </Text>
                </div>
                {row.hint ? (
                  <Text size="small" tone="secondary">
                    {row.hint}
                  </Text>
                ) : null}
                <blockquote className={cx(styles['body'])}>{row.body}</blockquote>
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setNotice(null);
                      setReceipt((r) => ({
                        key: (r?.key ?? 0) + 1,
                        initial: receiptPrefill(sms, phones),
                      }));
                    }}
                  >
                    Saisir un reçu
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AddPhoneDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(label) => {
          setAdding(false);
          setNotice(`« ${label} » ajouté. Il passera « Actif » dès son premier SMS.`);
          void load();
        }}
      />
      {receipt ? (
        <ReceiptForm
          key={receipt.key}
          open
          initial={receipt.initial}
          onClose={() => setReceipt(null)}
          onRecorded={(message) => {
            setReceipt(null);
            setNotice(message);
            void load();
          }}
        />
      ) : null}
    </Stack>
  );
}
