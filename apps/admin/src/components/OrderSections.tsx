'use client';

import { useState } from 'react';
import type { OrderDropoff, OrderHistoryEntry } from '@djafat/sdk';
import { Badge, Heading, Text, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import {
  addressLines,
  addressToCopy,
  historyView,
  paymentLine,
  recipientPhone,
} from '@/lib/order-panel';
import type { PaymentsRead } from '@/lib/order-reading';
import styles from './OrderSections.module.css';

/** FEAT-050 (SPEC-050-02): where the order goes — to read, to call, to copy. */
export function OrderAddress({ dropoff }: { readonly dropoff: OrderDropoff }) {
  const [copy, setCopy] = useState<'copied' | 'refused' | null>(null);
  const lines = addressLines(dropoff);
  const phone = recipientPhone(dropoff);
  const copied = addressToCopy(dropoff);

  async function copyAddress(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopy('copied');
    } catch {
      setCopy('refused');
    }
  }

  return (
    <section aria-labelledby="order-address" className={cx(styles['section'])}>
      <Heading level={3} id="order-address">
        Livraison
      </Heading>
      {copied === null ? <Text>Adresse non renseignée.</Text> : null}
      {lines.map((line, i) => (
        <p key={i} className={cx(styles['line'])}>
          {line}
        </p>
      ))}
      {phone ? (
        <p className={cx(styles['line'])}>
          Tél.{' '}
          <a href={phone.href} className={cx(styles['phone'])}>
            {phone.words}
          </a>
        </p>
      ) : null}
      {copied !== null ? (
        <div className={cx(styles['actions'])}>
          <Button variant="secondary" onClick={() => void copyAddress(copied)}>
            Copier l’adresse
          </Button>
          <span role="status">
            {copy === 'copied' ? 'Adresse copiée.' : null}
            {copy === 'refused' ? 'Copie impossible : sélectionnez le texte.' : null}
          </span>
        </div>
      ) : null}
    </section>
  );
}

/** FEAT-050 (SPEC-050-03): the order's payments, for reading only. */
export function OrderPayments({
  payments,
  now,
}: {
  readonly payments: PaymentsRead;
  readonly now: number;
}) {
  if (payments.kind === 'absent') return null;
  return (
    <section aria-labelledby="order-payment" className={cx(styles['section'])}>
      <Heading level={3} id="order-payment">
        Paiement
      </Heading>
      {payments.kind === 'error' ? <Text>Le paiement n’a pas pu être lu.</Text> : null}
      {payments.kind === 'ready' && payments.items.length === 0 ? (
        <Text>Aucun paiement.</Text>
      ) : null}
      {payments.kind === 'ready' && payments.items.length > 0 ? (
        <ul className={cx(styles['list'])}>
          {payments.items.map((payment) => {
            const line = paymentLine(payment, now);
            return (
              <li key={line.id} className={cx(styles['entry'])}>
                <div className={cx(styles['head'])}>
                  <span>
                    {line.method} · <span className={cx(styles['amount'])}>{line.amount}</span>
                  </span>
                  <Badge tone={line.status.tone}>{line.status.words}</Badge>
                </div>
                <p className={cx(styles['small'])}>
                  {line.time}
                  {line.reference ? ` · Référence ${line.reference}` : null}
                </p>
                {line.refunds.map((refund) => (
                  <p key={refund.id} className={cx(styles['small'])}>
                    {refund.words}
                  </p>
                ))}
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

/** FEAT-050 (SPEC-050-04): the last step, and the whole history once asked for. */
export function OrderHistory({
  history,
  now,
}: {
  readonly history: readonly OrderHistoryEntry[];
  readonly now: number;
}) {
  const [open, setOpen] = useState(false);
  const { lines, last } = historyView(history, now);
  if (lines.length === 0) return null;
  return (
    <section aria-labelledby="order-history" className={cx(styles['section'])}>
      <Heading level={3} id="order-history">
        {open ? 'Historique' : 'Dernière étape'}
      </Heading>
      {open ? (
        <ol id="order-history-lines" className={cx(styles['list'])}>
          {lines.map((line, i) => (
            <li key={i} className={cx(styles['step'])}>
              <span className={cx(styles['time'])}>{line.time}</span>
              <span className={cx(styles['words'])}>
                {line.words}
                {line.detail ? (
                  <span className={cx(styles['detail'])}> · {line.detail}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      ) : last ? (
        <p className={cx(styles['line'])}>
          {last.words} · {last.time}
        </p>
      ) : null}
      <div className={cx(styles['toggle'])}>
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Masquer l’historique' : `Voir l’historique (${lines.length})`}
        </Button>
      </div>
    </section>
  );
}
