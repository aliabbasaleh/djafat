'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { RestaurantProfile } from '@djafat/sdk';
import { Container, cx } from '@djafat/ui';
import { AppShell } from '@/components/ui-client';
import { api } from '@/lib/api';
import { getStoredUser, hasRestaurantAccess } from '@/lib/auth-storage';
import { useRoomRealtime } from '@/lib/realtime';
import {
  RESTAURANT_TABS,
  readNewOrders,
  restaurantContext,
  restaurantNav,
} from '@/lib/restaurant-nav';
import { RestaurantShellRefresh } from '@/lib/restaurant-shell';
import { signOut } from '@/lib/session';
import { icon, logo } from '@/components/brand';
import styles from './layout.module.css';

type ShellProfile = Pick<RestaurantProfile, 'id' | 'name' | 'availability'>;

/**
 * The auth gate + nav for every `/restaurant/**` page (Bloc 10, docs/33) —
 * scoped to THIS segment only, so `/login` never sees it (no redirect loop).
 * Client-side only: the session lives in `localStorage`, unreadable during
 * server rendering — same constraint `apps/admin`/`apps/web` already
 * documented for their own gated segments.
 *
 * FEAT-026 (SPEC-026-02): the menu is the kit's `AppShell` — tabs on a phone,
 * the narrow column from 905 px, the side menu from 1240 px — with the
 * restaurant's name and state and the number of new orders.
 */
export default function RestaurantLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [profile, setProfile] = useState<ShellProfile | null>(null);
  const [newOrders, setNewOrders] = useState<number | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (!hasRestaurantAccess(user)) {
      router.replace('/login');
      return;
    }
    setUserName(user?.fullName ?? null);
    setChecked(true);
  }, [router, pathname]);

  // R2: the name and the state; « Restaurant » without a state while unread or on error.
  const readProfile = useCallback(() => {
    api.restaurant.getMine().then(
      (mine) => setProfile({ id: mine.id, name: mine.name, availability: mine.availability }),
      () => setProfile(null),
    );
  }, []);
  // R3, R5: the number of new orders; none on error, without a message.
  const readCount = useCallback(() => {
    void readNewOrders(api.restaurant).then(setNewOrders);
  }, []);

  // R4: read on opening and at every page change…
  useEffect(() => {
    if (!checked) return;
    readProfile();
    readCount();
  }, [checked, pathname, readProfile, readCount]);

  // …when the browser tab comes back…
  useEffect(() => {
    if (!checked) return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      readProfile();
      readCount();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [checked, readProfile, readCount]);

  // …and at every event of the restaurant's realtime room (order received, accepted, refused…).
  useRoomRealtime(profile ? `restaurant:orders:${profile.id}` : null, readCount);

  function logout() {
    // FEAT-004: revoke server-side, then clear locally, then leave.
    void signOut().then(() => router.push('/login'));
  }

  if (!checked) return null; // avoids a flash of protected chrome before the redirect fires

  return (
    <RestaurantShellRefresh.Provider value={readProfile}>
      <AppShell
        logoSrc={logo}
        iconSrc={icon}
        appName="Restaurant"
        homeHref="/restaurant"
        groups={restaurantNav(newOrders)}
        tabs={RESTAURANT_TABS}
        mid="rail"
        context={restaurantContext(profile)}
        account={{ name: userName, role: 'Compte restaurant', onSignOut: logout }}
      >
        <Container className={cx(styles['main'])}>{children}</Container>
      </AppShell>
    </RestaurantShellRefresh.Provider>
  );
}
