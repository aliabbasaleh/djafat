import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { CourierApplication, CourierProfile, Delivery, DeliveryOffer } from '@djafat/sdk';
import { ApiClientError } from '@djafat/sdk';
import { api } from './api';
import { useAuth } from './auth-context';
import { useForegroundLocationReporting } from './location';
import { useCourierRealtime } from './realtime';
import { inProgress, reportsPosition, stateAfterFailedRead } from './home';
import { screenLock } from './keep-awake';
import { useScreenKeptOn } from './screen-keeper';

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
 * — the Accueil, the bar above the tabs and the offer read the same data, with one realtime
 * subscription (`courier:{id}`, a hint to read again, never applied directly). While the courier
 * is online their position is reported whatever the screen.
 *
 * FEAT-033 (SPEC-033-02 R1, FEAT-033-Q25): mounted by `app/(app)/_layout.tsx`, above every screen
 * of the app, so the offer covers them all (the papers too); the tabs read again each time they
 * come back in front (`app/(app)/(tabs)/_layout.tsx`).
 *
 * FEAT-046: the same status keeps the screen on (SPEC-046-04 R1), and a read that got no answer
 * at all once the data were read keeps them on screen (SPEC-046-05 R1).
 */
export function CourierLiveProvider({ children }: { children: ReactNode }) {
  const { signOut } = useAuth();
  const [state, setState] = useState<LiveState>('loading');
  const [profile, setProfile] = useState<CourierProfile | null>(null);
  const [application, setApplication] = useState<CourierApplication | null>(null);
  const [offer, setOffer] = useState<DeliveryOffer | null>(null);
  const [activeDelivery, setActiveDelivery] = useState<Delivery | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Dispatch only offers a course to a courier whose position is fresh: report it while online,
  // and while the server holds the courier `busy` — during a delivery, and while an offer waits
  // (FEAT-033-Q29). The delivery screen relies on this too.
  const working = reportsPosition(profile?.status);
  useForegroundLocationReporting(working);
  // FEAT-046 (SPEC-046-04 R1–R3): the same decision keeps the screen on, on the last status read.
  useScreenKeptOn(working, screenLock);
  /** The last read asked: an older answer arriving after a newer one is dropped (FEAT-033 review). */
  const lastRead = useRef(0);

  const reload = useCallback(async () => {
    const read = ++lastRead.current;
    try {
      const [p, offers, active, app] = await Promise.all([
        api.courier.getProfile(),
        api.courier.offers.list(),
        api.courier.deliveries.listActive(),
        applicationOrNone(),
      ]);
      if (read !== lastRead.current) return;
      setProfile(p);
      setApplication(app);
      setOffer(offers[0] ?? null);
      setActiveDelivery(inProgress(active));
      setNow(Date.now());
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        await signOut();
        return;
      }
      if (read !== lastRead.current) return;
      // SPEC-046-05 R1, R2: no answer at all after a first read keeps the data; else the error.
      setState((current) => stateAfterFailedRead(current, err));
    }
    // `signOut` keeps its identity (a `useCallback` without dependencies in `auth-context`).
  }, [signOut]);

  // Read once when the app opens; the tabs read again each time they come back in front.
  useEffect(() => {
    void reload();
  }, [reload]);

  useCourierRealtime(reload);

  // The countdown's tick, only while an offer is there — kept across reads of the same offer (each
  // read brings a new object), so the ring's rhythm does not jump.
  const offerId = offer?.id ?? null;
  useEffect(() => {
    if (!offerId) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [offerId]);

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
