'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, pendingView, type RestaurantOrderSummary } from '@djafat/sdk';
import { EmptyState, ErrorState, Heading, Icon, Skeleton, Stack, Text, cx } from '@djafat/ui';
import { Alert, Button } from '@/components/ui-client';
import { ApplicationPending } from '@/components/ApplicationPending';
import { ApplicationSteps } from '@/components/ApplicationSteps';
import { OrderBoard } from '@/components/OrderBoard';
import { RefuseDialog } from '@/components/RefuseDialog';
import { LiveChip, SoundChip, SoundNotice } from '@/components/SoundControl';
import { api } from '@/lib/api';
import { useRestaurantApplication } from '@/lib/application';
import { clearSession, getStoredUser } from '@/lib/auth-storage';
import { useConsole } from '@/lib/console-orders';
import { useNow } from '@/lib/use-now';
import styles from './page.module.css';

/** FEAT-022 (SPEC-022-05 R4): « Validé » shows until its owner closes it, once per restaurant. */
const VALIDATED_SEEN_KEY = 'djafat.restaurant.validated-seen';

function validatedSeen(restaurantId: string): boolean {
  try {
    return window.localStorage.getItem(`${VALIDATED_SEEN_KEY}.${restaurantId}`) === '1';
  } catch {
    return true;
  }
}

/**
 * The console's home (FEAT-022, SPEC-022-05): a restaurant that signed up and
 * is not validated yet sees its five steps (FEAT-022-VIS04) and, once sent, the
 * pending page (FEAT-052, SPEC-052-04); once validated —
 * or created by the team, with no application — the order board.
 */
export default function RestaurantHome() {
  const { application, setApplication } = useRestaurantApplication();
  const [showValidated, setShowValidated] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    if (application?.status === 'approved') {
      setShowValidated(!validatedSeen(application.restaurantId));
    }
  }, [application]);

  if (application === undefined) {
    return (
      <Stack gap="sm" aria-busy="true" aria-label="Chargement de l'accueil">
        <Skeleton height={40} />
        <Skeleton height={240} radius="8px" />
      </Stack>
    );
  }
  if (application && application.status !== 'approved') {
    const pending = pendingView('restaurant', application, getStoredUser()?.fullName);
    if (pending && !reading) {
      return (
        <ApplicationPending view={pending} justSent={justSent} onSee={() => setReading(true)} />
      );
    }
    return (
      <ApplicationSteps
        application={application}
        onChange={(next) => {
          setJustSent(next.status === 'pending_review');
          setReading(false);
          setApplication(next);
        }}
        {...(pending ? { onBack: () => setReading(false) } : {})}
      />
    );
  }
  return (
    <Stack gap="lg">
      {application && showValidated && (
        <Alert
          tone="success"
          onDismiss={() => {
            setShowValidated(false);
            try {
              window.localStorage.setItem(`${VALIDATED_SEEN_KEY}.${application.restaurantId}`, '1');
            } catch {
              // Best effort: it shows again next time.
            }
          }}
        >
          Validé : votre restaurant est visible des clients.
        </Alert>
      )}
      <OrderBoardPage />
    </Stack>
  );
}

/**
 * The kitchen's order board (FEAT-032, SPEC-032-01): the orders come from the console's frame, which reads them
 * at every event of the restaurant's realtime room and every 20 s (SPEC-032-02 R1) — a REST reading is always
 * what renders, an event only asks for one. « Commandes », the sound and the connection on top; the board; the
 * refusal's dialog. The cards' minutes move every 30 s.
 */
function OrderBoardPage() {
  const router = useRouter();
  const frame = useConsole();
  const now = useNow(30_000);
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [refusing, setRefusing] = useState<RestaurantOrderSummary | null>(null);

  if (!frame) return null;
  const { orders, failed, reload, live, prepTimeMin, sound } = frame;

  async function act(order: RestaurantOrderSummary, send: () => Promise<unknown>) {
    setBusy((current) => new Set(current).add(order.id));
    try {
      await send();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      // A refused action (the order changed elsewhere): the reading below shows the order's real state.
    } finally {
      // Read again first: the button stays busy until the card shows the order's new step.
      await reload();
      setBusy((current) => {
        const next = new Set(current);
        next.delete(order.id);
        return next;
      });
    }
  }

  return (
    <Stack gap="md">
      <div className={cx(styles['header'])}>
        <Heading level={1}>Commandes</Heading>
        <div className={cx(styles['chips'])}>
          <SoundChip sound={sound} />
          <LiveChip live={live} />
        </div>
      </div>
      <SoundNotice sound={sound} />

      {orders === null && !failed && (
        <Stack gap="sm" aria-busy="true" aria-label="Chargement des commandes">
          <Skeleton height={58} />
          <Skeleton height={240} radius="8px" />
        </Stack>
      )}
      {orders === null && failed && (
        <ErrorState
          title="Impossible de charger les commandes"
          action={<Button onClick={() => void reload()}>Réessayer</Button>}
        />
      )}
      {orders !== null && orders.length === 0 && (
        <EmptyState
          icon={<Icon name="receipt-text" size={24} />}
          title="Aucune commande en cours"
          message="Le tableau se met à jour tout seul."
        />
      )}
      {orders !== null && orders.length > 0 && (
        <OrderBoard
          orders={orders}
          now={now}
          prepMin={prepTimeMin}
          busy={busy}
          onAccept={(order) => void act(order, () => api.restaurant.orders.confirm(order.id))}
          onRefuse={setRefusing}
          onReady={(order) => void act(order, () => api.restaurant.orders.ready(order.id))}
        />
      )}

      <Text size="small" tone="muted">
        Les commandes livrées, annulées ou refusées sont dans l’
        <a href="/restaurant/history">historique</a>.
      </Text>

      <RefuseDialog
        order={refusing}
        onClose={() => setRefusing(null)}
        onRefuse={async (reason) => {
          const order = refusing;
          if (!order) return;
          setRefusing(null);
          await act(order, () => api.restaurant.orders.reject(order.id, reason));
        }}
      />
    </Stack>
  );
}
