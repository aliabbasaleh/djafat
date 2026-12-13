'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type MobileMoneyReceipt } from '@djafat/sdk';
import { EmptyState, ErrorState, Icon, Skeleton, Stack, Text, cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { DataTable } from '@/components/DataTable';
import { ReceiptForm } from '@/components/ReceiptForm';
import { RemitDialog } from '@/components/RemitDialog';
import { api } from '@/lib/api';
import { clearSession, getStoredUser, isFullAdmin } from '@/lib/auth-storage';
import {
  MATCHING_NOTE,
  RECEIPTS_EMPTY,
  RECEIPTS_LIMIT,
  RECEIPTS_TRUNCATED,
  REMIT_ADMINS_ONLY,
  receiptRow,
} from '@/lib/receipts';
import styles from './ReceiptsTab.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * FEAT-035 (SPEC-035-01, SPEC-035-02): the « Reçus mobile money » tab of the Finance page — the
 * transfers DJAFAT's merchant phone received and nothing used yet, « Saisir un reçu », and, for an
 * admin, « Versement d'un livreur » on each receipt.
 */
export function ReceiptsTab() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [receipts, setReceipts] = useState<readonly MobileMoneyReceipt[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [notice, setNotice] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [remitting, setRemitting] = useState<MobileMoneyReceipt | null>(null);
  // null until the stored account is read (after the first render): neither note nor button flashes.
  const [canRemit, setCanRemit] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setState((s) => (s === 'ready' ? s : 'loading'));
    try {
      const result = await api.admin.receipts.list();
      setReceipts(result.receipts);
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
    setCanRemit(isFullAdmin(getStoredUser()));
    void load();
  }, [load]);

  function finish(message: string) {
    setFormOpen(false);
    setRemitting(null);
    setNotice(message);
    void load();
  }

  const rows = receipts.map((r) => ({ receipt: r, row: receiptRow(r, now) }));

  return (
    <Stack gap="md">
      <div className={cx(styles['top'])}>
        <Text tone="secondary" className={cx(styles['note'])}>
          {MATCHING_NOTE}
        </Text>
        <Button
          onClick={() => {
            setNotice(null);
            setFormOpen(true);
          }}
        >
          <Icon name="plus" size={20} /> Saisir un reçu
        </Button>
      </div>

      <div aria-live="polite">{notice ? <Alert tone="success">{notice}</Alert> : null}</div>

      {canRemit === false ? (
        <Text size="small" tone="secondary">
          {REMIT_ADMINS_ONLY}
        </Text>
      ) : null}

      {state === 'loading' && (
        <Stack gap="sm" aria-busy="true" aria-label="Chargement des reçus">
          <Skeleton height={40} />
          <Skeleton height={160} radius="8px" />
        </Stack>
      )}

      {state === 'error' && (
        <ErrorState
          title="Impossible de charger les reçus"
          action={<Button onClick={() => void load()}>Réessayer</Button>}
        />
      )}

      {state === 'ready' && rows.length === 0 && (
        <EmptyState icon={<Icon name="smartphone" size={24} />} title={RECEIPTS_EMPTY} />
      )}

      {state === 'ready' && rows.length > 0 && (
        <>
          <DataTable
            keyFor={(r) => r.row.id}
            rows={rows}
            columns={[
              {
                header: 'Montant',
                render: (r) => <strong className={cx(styles['amount'])}>{r.row.amount}</strong>,
              },
              { header: 'Opérateur', render: (r) => r.row.operator },
              { header: 'Reçu le', render: (r) => r.row.when },
              {
                header: 'N° de transaction',
                render: (r) => <code className={cx(styles['reference'])}>{r.row.reference}</code>,
              },
              { header: 'Envoyé par', render: (r) => r.row.sender },
              ...(canRemit === true
                ? [
                    {
                      header: '',
                      render: (r: (typeof rows)[number]) => (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setNotice(null);
                            setRemitting(r.receipt);
                          }}
                        >
                          Versement d’un livreur
                        </Button>
                      ),
                    },
                  ]
                : []),
            ]}
          />
          {receipts.length >= RECEIPTS_LIMIT ? (
            <Text size="small" tone="secondary">
              {RECEIPTS_TRUNCATED}
            </Text>
          ) : null}
        </>
      )}

      <ReceiptForm open={formOpen} onClose={() => setFormOpen(false)} onRecorded={finish} />
      <RemitDialog
        receipt={remitting}
        onClose={() => setRemitting(null)}
        onRemitted={finish}
        onStale={() => void load()}
      />
    </Stack>
  );
}
