'use client';

import { useEffect, useState } from 'react';
import type { MobileMoneyReceipt } from '@djafat/sdk';
import { Skeleton, Stack, Text } from '@djafat/ui';
import { AdaptiveDialog, Alert, Button, Radio } from '@/components/ui-client';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { PAYMENT_PROVIDER, wordsOf } from '@/lib/labels';
import { readPerson } from '@/lib/people';
import {
  cashHolders,
  remitErrorMessage,
  remitErrorRefreshes,
  remittedMessage,
  type CashHolder,
  type CourierCashEntry,
} from '@/lib/receipts';
import { phoneText } from '@/lib/settings';
import styles from './ReceiptForm.module.css';

/** SPEC-035-02 R2: the list is read 50 at a time (the server's maximum), 100 couriers at most. */
const PAGE = 50;
const MAX_COURIERS = 100;

async function readCashEntries(): Promise<CourierCashEntry[]> {
  const ids: string[] = [];
  for (let page = 1; ids.length < MAX_COURIERS; page++) {
    const result = await api.admin.couriers.list({ page, limit: PAGE });
    ids.push(...result.items.map((c) => c.userId));
    if (result.items.length < PAGE || ids.length >= result.total) break;
  }
  return Promise.all(
    ids.slice(0, MAX_COURIERS).map(async (userId) => {
      const [person, cash] = await Promise.all([
        readPerson(userId),
        api.admin.couriers.cash(userId).catch(() => null),
      ]);
      return { userId, person, cash };
    }),
  );
}

interface RemitDialogProps {
  readonly receipt: MobileMoneyReceipt | null;
  readonly onClose: () => void;
  /** Done: the sentence to show above the list (SPEC-035-02 R5). */
  readonly onRemitted: (message: string) => void;
  /** The receipt moved on (used or gone): the list must be read again (R6). */
  readonly onStale: () => void;
}

/**
 * FEAT-035 (SPEC-035-02): « Versement d'un livreur » — the receipt recalled, the couriers holding
 * cash (the most loaded first), one chosen, then confirmed once. The server re-checks everything
 * under its lock (`courier-remittance.service.ts`).
 */
export function RemitDialog({ receipt, onClose, onRemitted, onStale }: RemitDialogProps) {
  const [holders, setHolders] = useState<CashHolder[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!receipt) return;
    let current = true;
    setHolders(null);
    setLoadFailed(false);
    setChosen(null);
    setFailure(null);
    readCashEntries().then(
      (entries) => current && setHolders(cashHolders(entries, receipt.amount)),
      () => current && setLoadFailed(true),
    );
    return () => {
      current = false;
    };
  }, [receipt, attempt]);

  function close() {
    if (!busy) onClose();
  }

  async function confirm() {
    if (!receipt || !chosen || busy) return;
    const holder = holders?.find((h) => h.userId === chosen);
    setBusy(true);
    setFailure(null);
    try {
      const done = await api.admin.receipts.remit(receipt.id, chosen);
      setBusy(false);
      onRemitted(remittedMessage(holder?.name ?? 'Le livreur', done.cashHeld));
    } catch (err) {
      setBusy(false);
      setFailure(remitErrorMessage(err));
      if (remitErrorRefreshes(err)) onStale();
    }
  }

  return (
    <AdaptiveDialog
      open={receipt !== null}
      onClose={close}
      title="Versement d’un livreur"
      footer={
        <div className={styles['actions']}>
          <Button variant="secondary" onClick={close} disabled={busy}>
            Annuler
          </Button>
          {holders && holders.length > 0 ? (
            <Button onClick={() => void confirm()} loading={busy} disabled={!chosen}>
              Confirmer le versement
            </Button>
          ) : null}
        </div>
      }
    >
      {receipt ? (
        <Stack gap="md">
          <Text>
            {formatMoney(receipt.amount)} reçus par{' '}
            {wordsOf(PAYMENT_PROVIDER, receipt.providerCode)} de {phoneText(receipt.senderPhone)},
            transaction {receipt.transactionRef}. Choisissez le livreur qui a envoyé ses espèces.
          </Text>
          {failure ? <Alert tone="danger">{failure}</Alert> : null}
          {loadFailed ? (
            <Alert tone="danger" title="Impossible de lire les livreurs">
              <Button variant="secondary" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                Réessayer
              </Button>
            </Alert>
          ) : holders === null ? (
            <Stack gap="sm" aria-busy="true" aria-label="Chargement des livreurs">
              <Skeleton height={44} />
              <Skeleton height={44} />
            </Stack>
          ) : holders.length === 0 ? (
            <Text tone="secondary">Aucun livreur n’a d’espèces sur lui.</Text>
          ) : (
            <fieldset className={styles['holders']}>
              <legend className={styles['legend']}>Livreurs qui ont des espèces</legend>
              {holders.map((h) => (
                <Radio
                  key={h.userId}
                  name="courier"
                  value={h.userId}
                  checked={chosen === h.userId}
                  onChange={() => setChosen(h.userId)}
                  label={`${h.name} · ${h.phone} · ${h.held} sur lui${h.blocked ? ' · bloqué' : ''}${
                    h.lessThanReceipt ? ' · moins que ce reçu' : ''
                  }`}
                />
              ))}
            </fieldset>
          )}
        </Stack>
      ) : null}
    </AdaptiveDialog>
  );
}
