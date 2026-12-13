'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ApiClientError,
  changeTopicText,
  type ApplicationType,
  type ApplicationsQueue,
} from '@djafat/sdk';
import { Heading, Icon, Stack, EmptyState, ErrorState, Skeleton, Text, cx } from '@djafat/ui';
import { Button, Tabs } from '@/components/ui-client';
import { DataTable } from '@/components/DataTable';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { sentOn } from '@/lib/applications';
import styles from '@/components/ListPage.module.css';

type LoadState = 'loading' | 'ready' | 'error';

function typeFromUrl(): ApplicationType {
  return new URLSearchParams(window.location.search).get('type') === 'courier'
    ? 'courier'
    : 'restaurant';
}

/**
 * FEAT-022 (SPEC-022-07 R1, R6, FEAT-022-VIS06): « Demandes à vérifier » — the
 * applications sent to DJAFAT, oldest first, in two tabs that show their
 * number, then the changes made after a validation (a new Mobile Money
 * number, a new paper). Admins only (the entry is hidden for support and
 * finance, and the API refuses them).
 */
export default function ApplicationsPage() {
  const router = useRouter();
  const [type, setType] = useState<ApplicationType>('restaurant');
  const [state, setState] = useState<LoadState>('loading');
  const [queue, setQueue] = useState<ApplicationsQueue | null>(null);

  const load = useCallback(
    async (t: ApplicationType) => {
      setState('loading');
      try {
        setQueue(await api.admin.applications.list(t));
        setState('ready');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          clearSession();
          router.replace('/login');
          return;
        }
        setState('error');
      }
    },
    [router],
  );

  useEffect(() => {
    const initial = typeFromUrl();
    setType(initial);
    void load(initial);
  }, [load]);

  function choose(id: string) {
    const next: ApplicationType = id === 'courier' ? 'courier' : 'restaurant';
    setType(next);
    window.history.replaceState(null, '', `/admin/applications?type=${next}`);
    void load(next);
  }

  const counts = queue?.counts;
  return (
    <Stack gap="lg">
      <div className={cx(styles['header'])}>
        <Heading level={1}>Demandes à vérifier</Heading>
      </div>

      <Tabs
        aria-label="Type de demande"
        activeId={type}
        onChange={choose}
        countLabel={(n) => `${n} demande${n > 1 ? 's' : ''}`}
        items={[
          { id: 'restaurant', label: 'Restaurants', count: counts?.restaurant },
          { id: 'courier', label: 'Livreurs', count: counts?.courier },
        ]}
      />

      <div role="tabpanel" id={`tabpanel-${type}`} aria-labelledby={`tab-${type}`}>
        {state === 'loading' && (
          <Stack gap="sm" aria-busy="true" aria-label="Chargement des demandes">
            <Skeleton height={40} />
            <Skeleton height={160} radius="8px" />
          </Stack>
        )}

        {state === 'error' && (
          <ErrorState
            title="Impossible de charger les demandes"
            action={<Button onClick={() => void load(type)}>Réessayer</Button>}
          />
        )}

        {state === 'ready' && queue && queue.items.length === 0 && queue.changes.length === 0 && (
          <EmptyState
            icon={<Icon name="circle-check" size={24} />}
            title={type === 'courier' ? 'Aucun livreur à vérifier' : 'Aucun restaurant à vérifier'}
          />
        )}

        {state === 'ready' && queue && queue.items.length > 0 && (
          <Stack gap="sm">
            <Text tone="muted" size="small">
              Les plus anciennes d’abord.
            </Text>
            <DataTable
              keyFor={(row) => row.id}
              rows={queue.items}
              columns={[
                { header: 'Nom', render: (row) => row.name ?? '—' },
                { header: 'Quartier', render: (row) => row.neighbourhood ?? '—' },
                { header: 'Envoi', render: (row) => sentOn(row.submittedAt) },
                {
                  header: '',
                  render: (row) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      href={`/admin/applications/${type}/${row.id}`}
                      aria-label={`Ouvrir le dossier de ${row.name ?? 'ce demandeur'}`}
                    >
                      Ouvrir
                    </Button>
                  ),
                },
              ]}
            />
          </Stack>
        )}

        {state === 'ready' && queue && queue.changes.length > 0 && (
          <Stack gap="sm">
            <Heading level={2} size="h3">
              Changements après validation ({queue.changes.length})
            </Heading>
            <Text tone="muted" size="small">
              Un nouveau numéro Mobile Money ou un nouveau papier ; d’ici votre accord, la valeur
              déjà validée reste en place.
            </Text>
            <DataTable
              keyFor={(row) => row.id}
              rows={queue.changes}
              columns={[
                { header: 'Nom', render: (row) => row.name ?? '—' },
                { header: 'Changement', render: (row) => changeTopicText(row.topic) },
                {
                  header: 'Demande',
                  render: (row) => sentOn(row.createdAt).replace('envoyée', 'demandé'),
                },
                {
                  header: '',
                  render: (row) => (
                    <Button
                      variant="secondary"
                      size="sm"
                      href={`/admin/applications/${type}/${row.subjectId}`}
                      aria-label={`Ouvrir : ${changeTopicText(row.topic)} de ${row.name ?? 'ce demandeur'}`}
                    >
                      Ouvrir
                    </Button>
                  ),
                },
              ]}
            />
          </Stack>
        )}
      </div>
    </Stack>
  );
}
