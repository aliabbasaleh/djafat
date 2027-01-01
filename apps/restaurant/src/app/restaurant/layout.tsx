'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ApiClientError, type RestaurantOrderSummary, type RestaurantProfile } from '@djafat/sdk';
import { Container, cx } from '@djafat/ui';
import { Alert, AppShell } from '@/components/ui-client';
import { CancelledBar } from '@/components/CancelledBar';
import { ConsoleLoading } from '@/components/ConsoleLoading';
import { OfflineBanner } from '@/components/OfflineBanner';
import { PauseQuestion, PauseReminder } from '@/components/PauseControls';
import { api } from '@/lib/api';
import { clearSession, getStoredUser, hasRestaurantAccess, isOwner } from '@/lib/auth-storage';
import { newOrderIds } from '@/lib/board';
import { ConsoleContext, SOUND_PREF_KEY, type ConsoleState } from '@/lib/console-orders';
import { newsNotices, unseenCancelled } from '@/lib/order-news';
import {
  applyPause,
  parsePauseMemory,
  pauseControl,
  pauseMemoryKey,
  pauseStatus,
  pressPause,
  rememberPause,
  reminderDue,
  reminderText,
  snoozeReminder,
  type PauseMemory,
} from '@/lib/pause';
import { useRoomRealtime } from '@/lib/realtime';
import { RESTAURANT_TABS, restaurantContext, restaurantNav } from '@/lib/restaurant-nav';
import { RestaurantShellRefresh } from '@/lib/restaurant-shell';
import {
  CANCEL_RING_EVERY_MS,
  CANCEL_RING_FOR_MS,
  RING_START,
  ringStep,
  type RingState,
} from '@/lib/ring';
import { signOut } from '@/lib/session';
import {
  playCancelledChime,
  playNewOrderChime,
  primeOnGesture,
  primeSound,
  soundReady,
  subscribeSound,
} from '@/lib/sound';
import { useNow } from '@/lib/use-now';
import { useOrderNews } from '@/lib/use-order-news';
import { icon, logo } from '@/components/brand';
import styles from './layout.module.css';

type ShellProfile = Pick<RestaurantProfile, 'id' | 'name' | 'availability' | 'prepTimeMin'>;

/** SPEC-032-02 R1: the orders are read again every 20 s, in case the realtime room is cut. */
const READ_EVERY_MS = 20_000;

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Best effort: the choice is simply not kept.
  }
}

/**
 * The auth gate + frame of every `/restaurant/**` page (Bloc 10, docs/33; FEAT-026, SPEC-026-02) — scoped to
 * this segment only, so `/login` never sees it. Client-side only: the session lives in `localStorage`.
 *
 * FEAT-032: the frame reads the orders once for every page (SPEC-032-02 R1) and shares them with the board
 * (`ConsoleContext`); it rings while an order waits (R2, R3), on every page; its state is the pause switch, with
 * its question, the team's refusal and the « Toujours en pause » reminder (SPEC-032-04).
 *
 * FEAT-051 (SPEC-051-04, F-21): a cancelled order is said at the top of every page, with its own sound, until
 * « Vu »; the bell keeps a day of what others did with the orders.
 */
export default function RestaurantLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [owner, setOwner] = useState(false);
  const [profile, setProfile] = useState<ShellProfile | null>(null);
  const [orders, setOrders] = useState<readonly RestaurantOrderSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [soundChosen, setSoundChosen] = useState(false);
  const [soundAllowed, setSoundAllowed] = useState(false);
  const [asking, setAsking] = useState(false);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'danger'; text: string } | null>(null);
  const [memory, setMemory] = useState<PauseMemory | null>(null);
  const ring = useRef<RingState>(RING_START);
  const cancelRing = useRef<RingState>(RING_START);
  const now = useNow(15_000);

  useEffect(() => {
    const user = getStoredUser();
    if (!hasRestaurantAccess(user)) {
      router.replace('/login');
      return;
    }
    setUserName(user?.fullName ?? null);
    setOwner(isOwner(user));
    setChecked(true);
  }, [router, pathname]);

  // FEAT-026 R2: the name and the state; « Restaurant » without a state while unread or on error.
  const readProfile = useCallback(() => {
    api.restaurant.getMine().then(
      (mine) =>
        setProfile({
          id: mine.id,
          name: mine.name,
          availability: mine.availability,
          prepTimeMin: mine.prepTimeMin,
        }),
      () => setProfile(null),
    );
  }, []);

  // SPEC-032-02 R1: the orders in progress; a failed reading keeps the last ones, silently.
  const readOrders = useCallback(async () => {
    try {
      const page = await api.restaurant.orders.list();
      setOrders([...page.items]);
      setFailed(false);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      setFailed(true);
    }
  }, [router]);

  // Read on opening and at every page change…
  useEffect(() => {
    if (!checked) return;
    readProfile();
    void readOrders();
  }, [checked, pathname, readProfile, readOrders]);

  // …when the browser tab comes back…
  useEffect(() => {
    if (!checked) return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      readProfile();
      void readOrders();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [checked, readProfile, readOrders]);

  // …every 20 s, with the restaurant's state: reopened on another device, the reminder goes (SPEC-032-04)…
  useEffect(() => {
    if (!checked) return;
    const id = window.setInterval(() => {
      void readOrders();
      readProfile();
    }, READ_EVERY_MS);
    return () => window.clearInterval(id);
  }, [checked, readOrders, readProfile]);

  // …and at every event of the restaurant's realtime room (order received, accepted, refused…).
  const live = useRoomRealtime(profile ? `restaurant:orders:${profile.id}` : null, readOrders);

  // SPEC-032-02 R4: the sound's choice stays on the device; the browser says when it may play.
  useEffect(() => {
    setSoundChosen(readStorage(SOUND_PREF_KEY) === '1');
    setSoundAllowed(soundReady());
    return subscribeSound(() => setSoundAllowed(soundReady()));
  }, []);

  // R4: the sound chosen, the first click or key anywhere in the console lets it play (`primeOnGesture`).
  useEffect(() => {
    if (!soundChosen || soundAllowed) return;
    return primeOnGesture(window);
  }, [soundChosen, soundAllowed]);

  const chooseSound = useCallback((on: boolean) => {
    if (on) primeSound();
    setSoundChosen(on);
    writeStorage(SOUND_PREF_KEY, on ? '1' : '0');
  }, []);

  // SPEC-032-02 R2, R3: the ringing — checked every second and at every reading.
  const waiting = useMemo(() => (orders ? newOrderIds(orders) : []), [orders]);
  const soundOn = soundChosen && soundAllowed;
  // FEAT-051 (SPEC-051-04 R1, R2): the orders cancelled by others, and the sound they make for a minute.
  const news = useOrderNews(profile?.id ?? null, orders);
  const cancelled = useMemo(() => unseenCancelled(news.memory), [news.memory]);
  useEffect(() => {
    const step = () => {
      const at = Date.now();
      const { ring: play, next } = ringStep(ring.current, { waiting, soundOn, now: at });
      ring.current = next;
      if (play) playNewOrderChime();
      const recent = cancelled.filter((item) => at - item.at < CANCEL_RING_FOR_MS);
      const alarm = ringStep(
        cancelRing.current,
        { waiting: recent.map((item) => item.key), soundOn, now: at },
        CANCEL_RING_EVERY_MS,
      );
      cancelRing.current = alarm.next;
      if (alarm.ring) playCancelledChime(play ? 0.6 : 0);
    };
    step();
    const id = window.setInterval(step, 1_000);
    return () => window.clearInterval(id);
  }, [waiting, soundOn, cancelled]);

  // SPEC-032-04 R4: when this console saw the pause start — kept on the device, gone once reopened.
  useEffect(() => {
    if (!profile) return;
    const key = pauseMemoryKey(profile.id);
    const next = rememberPause(
      parsePauseMemory(readStorage(key)),
      profile.availability === 'PAUSED',
      Date.now(),
    );
    writeStorage(key, next ? JSON.stringify(next) : null);
    setMemory(next);
  }, [profile]);

  // An information of the frame goes by itself after a while; an error stays until it is closed (SPEC-032-04 R5).
  useEffect(() => {
    if (!notice || notice.tone !== 'info') return;
    const id = window.setTimeout(() => setNotice(null), 6_000);
    return () => window.clearTimeout(id);
  }, [notice]);

  const keepMemory = useCallback((restaurantId: string, next: PauseMemory | null) => {
    writeStorage(pauseMemoryKey(restaurantId), next ? JSON.stringify(next) : null);
    setMemory(next);
  }, []);

  // SPEC-032-04 R2, R5: pause (after the question) or reopen; a failure says so and the state is read again.
  const changeStatus = useCallback(
    async (status: 'paused' | 'active') => {
      if (!profile) return;
      setPauseBusy(true);
      setNotice(null);
      const outcome = await applyPause(
        status,
        () => api.restaurant.update(profile.id, { status }),
        Date.now(),
      );
      if (outcome.ok) keepMemory(profile.id, outcome.memory);
      else setNotice({ tone: 'danger', text: outcome.notice });
      setAsking(false);
      setPauseBusy(false);
      readProfile();
    },
    [profile, keepMemory, readProfile],
  );

  const control = profile ? pauseControl(profile.availability) : null;
  const onToggle = useCallback(() => {
    if (!control || control.kind !== 'switch') return;
    const press = pressPause(control.on, owner);
    if (press.kind === 'refuse') setNotice({ tone: 'info', text: press.message });
    else if (press.kind === 'ask') setAsking(true);
    else void changeStatus('active');
  }, [control, owner, changeStatus]);

  function stayPaused() {
    if (!profile || !memory) return;
    keepMemory(profile.id, snoozeReminder(memory, Date.now()));
  }

  function logout() {
    // FEAT-004: revoke server-side, then clear locally, then leave.
    void signOut().then(() => router.push('/login'));
  }

  const consoleState: ConsoleState = useMemo(
    () => ({
      orders,
      failed,
      reload: readOrders,
      live,
      prepTimeMin: profile?.prepTimeMin ?? null,
      sound: { chosen: soundChosen, ready: soundAllowed, choose: chooseSound },
    }),
    [orders, failed, readOrders, live, profile, soundChosen, soundAllowed, chooseSound],
  );

  // No menu, name or data before the session is checked (no flash of the console before the sign-in
  // page) — but no blank page either: FEAT-039 (F-79), a neutral loading screen sent by the server.
  if (!checked) return <ConsoleLoading />;

  const base = restaurantContext(profile);
  const context =
    profile && control
      ? { title: base.title, status: pauseStatus(control, owner, onToggle) }
      : base;
  const reminderOpen =
    profile?.availability === 'PAUSED' && !asking && reminderDue(memory, now, owner);

  return (
    <RestaurantShellRefresh.Provider value={readProfile}>
      <ConsoleContext.Provider value={consoleState}>
        <AppShell
          logoSrc={logo}
          iconSrc={icon}
          appName="Restaurant"
          homeHref="/restaurant"
          groups={restaurantNav(orders ? waiting.length : null)}
          tabs={RESTAURANT_TABS}
          mid="rail"
          context={context}
          account={{ name: userName, role: 'Compte restaurant', onSignOut: logout }}
          bell={{
            notices: newsNotices(news.memory.news, now),
            note: 'Les notifications restent 24 heures sur cet appareil.',
            onRead: news.read,
          }}
          // FEAT-048 (SPEC-048-04): « Hors connexion » at the top of every page, in view.
          banner={
            <>
              <OfflineBanner />
              <CancelledBar items={cancelled} onSeen={news.seen} />
            </>
          }
        >
          <Container className={cx(styles['main'])}>
            {notice && (
              <div className={cx(styles['notice'])}>
                <Alert tone={notice.tone} onDismiss={() => setNotice(null)}>
                  {notice.text}
                </Alert>
              </div>
            )}
            {children}
          </Container>
        </AppShell>
        {profile && (
          <PauseQuestion
            open={asking}
            name={profile.name}
            busy={pauseBusy}
            onConfirm={() => void changeStatus('paused')}
            onCancel={() => setAsking(false)}
          />
        )}
        {profile && memory && (
          <PauseReminder
            open={reminderOpen}
            {...reminderText(profile.name, memory, now)}
            busy={pauseBusy}
            onReopen={() => void changeStatus('active')}
            onStay={stayPaused}
          />
        )}
      </ConsoleContext.Provider>
    </RestaurantShellRefresh.Provider>
  );
}
