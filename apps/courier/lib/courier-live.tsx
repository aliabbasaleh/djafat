import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useFocusEffect } from 'expo-router';
import type { CourierApplication, CourierProfile, Delivery, DeliveryOffer } from '@djafat/sdk';
import { ApiClientError } from '@djafat/sdk';
import { api } from './api';
import { useAuth } from './auth-context';
import { useForegroundLocationReporting } from './location';
import { useCourierRealtime } from './realtime';

export type LiveState = 'loading' | 'ready' | 'error';

export interface CourierLive {
  readonly state: LiveState;
  readonly profile: CourierProfile | null;
  /** FEAT-022 (SPEC-022-06 R5): `null` for a courier created by the team. */
  readonly application: CourierApplication | null;
  readonly offer: DeliveryOffer | null;
  readonly activeDelivery: Delivery | null;
  /** The clock of the offer's countdown: it moves every second while an offer is there. */
  readonly now: number;
  readonly reload: () => Promise<void>;
}

const CourierLiveContext = createContext<CourierLive | null>(null);

/**
 * FEAT-022 (SPEC-022-06 R5): a courier who signed up has an application and
 * waits for DJAFAT; one created by the team has none and works as before.
 */
async function applicationOrNone(): Promise<CourierApplication | null> {
  try {
    return await api.courier.application.get();
  } catch (err) {
    if (err instanceof ApiClientError && err.code === 'APPLICATION_NOT_FOUND') return null;
    throw err;
  }
}

/**
 * FEAT-026 (SPEC-026-04 R8): the courier's profile, offer and delivery in progress, loaded once
 * for the tabs — the Accueil and the bar above the tabs read the same data, with one realtime
 * subscription (`courier:{id}`, a hint to read again, never applied directly). Moved from the
 * Accueil, where it lived before the tabs; while the courier is online their position is
 * reported whatever the tab, as when the Accueil stayed open under the other screens.
 */
export function CourierLiveProvider({ children }: { children: ReactNode }) {
  const { signOut } = useAuth();
  const [state, setState] = useState<LiveState>('loading');
  const [profile, setProfile] = useState<CourierProfile | null>(null);
  const [application, setApplication] = useState<CourierApplication | null>(null);
  const [offer, setOffer] = useState<DeliveryOffer | null>(null);
  const [activeDelivery, setActiveDelivery] = useState<Delivery | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Dispatch only offers a course to a courier whose position is fresh: report it while online.
  useForegroundLocationReporting(profile?.status === 'online');

  const reload = useCallback(async () => {
    try {
      const [p, offers, active, app] = await Promise.all([
        api.courier.getProfile(),
        api.courier.offers.list(),
        api.courier.deliveries.listActive(),
        applicationOrNone(),
      ]);
      setProfile(p);
      setApplication(app);
      setOffer(offers[0] ?? null);
      setActiveDelivery(active[0] ?? null);
      setNow(Date.now());
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        await signOut();
        return;
      }
      setState('error');
    }
    // `signOut` keeps its identity (a `useCallback` without dependencies in `auth-context`).
  }, [signOut]);

  // Read when the tabs open, and each time the courier comes back to them (from the delivery,
  // the papers): what changed meanwhile shows at once.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  useCourierRealtime(reload);

  // The countdown's tick, only while an offer is there.
  useEffect(() => {
    if (!offer) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [offer]);

  return (
    <CourierLiveContext.Provider
      value={{ state, profile, application, offer, activeDelivery, now, reload }}
    >
      {children}
    </CourierLiveContext.Provider>
  );
}

export function useCourierLive(): CourierLive {
  const live = useContext(CourierLiveContext);
  if (!live) throw new Error('useCourierLive outside CourierLiveProvider');
  return live;
}
