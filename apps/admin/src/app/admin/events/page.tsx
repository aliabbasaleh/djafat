'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type StuckEvent } from '@djafat/sdk';
import { EmptyState, ErrorState, Heading, Icon, Skeleton, Stack, Text, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { DataTable, Pagination } from '@/components/DataTable';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { eventLine, eventsHeading, type EventLine } from '@/lib/events';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';
/** R3: 20 per page. */
const LIMIT = 20;

/** R3: the last error cut to two lines, in full on a touch of « Voir l’erreur ». */
function ErrorText({ line }: { line: EventLine }) {
  const [open, setOpen] = useState(false);
  // The button only when the error does not fit in its two lines.
  const [cut, setCut] = useState(false);
  const text = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = text.current;
    if (el && !open) setCut(el.scrollHeight > el.clientHeight + 1);
  }, [line.error, open]);
  const id = `error-${line.id}`;
  return (
    <div className={cx(styles['error'])}>
      <p ref={text} id={id} className={cx(styles['errorText'], !open && styles['clamped'])}>
        {line.error}
      </p>
      {cut || open ? (
        <button
          type="button"
          className={cx(styles['toggle'])}
          aria-expanded={open}
          aria-controls={id}
          // its visible words first, then which event (WCAG 2.5.3; each row has one)
          aria-label={`${open ? 'Réduire l’erreur' : 'Voir l’erreur'} — ${line.type}, ${line.about}`}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Réduire l’erreur' : 'Voir l’erreur'}
        </button>
      ) : null}
    </div>
  );
}

/**
 * « Événements bloqués » (FEAT-034, SPEC-034-04): what the system could not send after several
 * tries — read only, nothing is repaired from here. Full admins only (the route's roles, the
 * menu's rule). The oldest first, in the server's order.
 */
export default function AdminEventsPage() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rows, setRows] = useState<readonly StuckEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const load = useCallback(
    async (p: number) => {
      setState('loading');
      try {
        const result = await api.admin.outbox.stuck({ page: p, limit: LIMIT });
        setRows(result.rows);
        setTotal(result.total);
        setPage(result.page);
        setState('ready');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        // R4: its own message (the server's, or the network's in French since FE-15)
        setLoadError(err instanceof ApiClientError ? err.message : null);
        setState('error');
      }
    },
    [router],
  );

  useEffect(() => {
    void load(1);
  }, [load]);

  const now = Date.now();
  const lines = rows.map((event) => eventLine(event, now));

  return (
    <Stack gap="lg">
      <Stack gap="xs">
        <Heading level={1}>Événements bloqués</Heading>
        <Text tone="secondary">
          Ces messages n’ont pas pu partir après plusieurs essais. Rien ne se répare d’ici.
        </Text>
      </Stack>

      {state === 'loading' ? (
        <Stack gap="sm" aria-busy="true" aria-label="Chargement des événements bloqués">
          <Skeleton height={40} />
          <Skeleton height={160} radius="8px" />
        </Stack>
      ) : null}

      {state === 'error' ? (
        <ErrorState
          title="Impossible de charger les événements bloqués"
          {...(loadError ? { message: loadError } : {})}
          action={<Button onClick={() => void load(page)}>Réessayer</Button>}
        />
      ) : null}

      {state === 'ready' && total === 0 ? (
        <EmptyState icon={<Icon name="circle-check" size={24} />} title={eventsHeading(0)} />
      ) : null}

      {state === 'ready' && total > 0 ? (
        <>
          <Heading level={2}>{eventsHeading(total)}</Heading>
          <DataTable
            keyFor={(line) => line.id}
            rows={lines}
            columns={[
              {
                header: 'Type',
                render: (line) => (
                  <span className={cx(styles['type'])}>
                    <span>{line.type}</span>
                    {line.type !== line.code ? (
                      <code className={cx(styles['code'])}>{line.code}</code>
                    ) : null}
                  </span>
                ),
              },
              { header: 'Objet', render: (line) => line.about },
              {
                header: 'Essais',
                render: (line) => <span className={cx(styles['number'])}>{line.attempts}</span>,
              },
              { header: 'Dernière erreur', render: (line) => <ErrorText line={line} /> },
              { header: 'Depuis', render: (line) => line.since },
            ]}
          />
          <Pagination page={page} limit={LIMIT} total={total} onPageChange={(p) => void load(p)} />
        </>
      ) : null}
    </Stack>
  );
}
