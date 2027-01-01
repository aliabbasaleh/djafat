'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Route } from 'next';
import { useRouter, usePathname } from 'next/navigation';
import { Container, cx, type ShellNavGroup } from '@djafat/ui';
import { AppShell } from '@/components/ui-client';
import { AdminCountsProvider } from '@/components/AdminCounts';
import { DeliveryAlertsBar, DeliveryAlertsList } from '@/components/DeliveryAlerts';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SearchDialog } from '@/components/SearchDialog';
import { StepUpProvider } from '@/components/StepUp';
import { TeamNewsOrder } from '@/components/TeamNewsOrder';
import { useDeliveryAlerts } from '@/components/useDeliveryAlerts';
import { useTeamNews } from '@/components/useTeamNews';
import { api } from '@/lib/api';
import { getStoredUser, hasAdminAccess, isFullAdmin } from '@/lib/auth-storage';
import { seesDeliveryAlerts } from '@/lib/delivery-alerts';
import { isSearchShortcut, shortcutFor } from '@/lib/search';
import { signOut } from '@/lib/session';
import { TEAM_NEWS_NOTE, teamNotices } from '@/lib/team-news';
import { icon, logo } from '@/components/brand';
import {
  NO_COUNTS,
  accountRole,
  adminGroups,
  firstAllowedHref,
  isAllowedPath,
  readAdminCounts,
  withCounts,
  type AdminCounts,
} from '@/lib/admin-nav';
import styles from './layout.module.css';

/**
 * The auth gate + nav for every `/admin/**` page (Bloc 9, docs/30
 * §admin-web) — scoped to THIS segment only, so `/login` never sees it (no
 * redirect loop). Client-side only: the session lives in `localStorage`,
 * unreadable during server rendering, same constraint `apps/web` already
 * documented for its own cart/order pages.
 *
 * FEAT-026 (SPEC-026-03): the menu is the kit's `AppShell` — a « Menu » button
 * on a phone, the side menu from 905 px — with the pages grouped by job and
 * the number of what waits for a decision.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  // The account's roles as one string: a page change that finds the same roles changes nothing.
  const [roles, setRoles] = useState<string | null>(null);
  const [counts, setCounts] = useState<AdminCounts>(NO_COUNTS);
  // FEAT-034: the counts read at least once (the Accueil's « … » until then).
  const [readKeys, setReadKeys] = useState<ReadonlySet<keyof AdminCounts>>(new Set());
  const shared = useMemo(() => ({ counts, read: readKeys }), [counts, readKeys]);
  const account = useMemo(() => (roles === null ? null : { roles: roles.split(' ') }), [roles]);
  const groups = useMemo<readonly ShellNavGroup[]>(() => adminGroups(account), [account]);
  // FEAT-047 (SPEC-047-05 R1, R2): « Rechercher » — administrators only (the restaurants' list is theirs).
  const canSearch = isFullAdmin(account);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcut, setShortcut] = useState<ReturnType<typeof shortcutFor> | null>(null);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  // FEAT-049: the delivery alerts, on every page — administrators and support.
  const [userId, setUserId] = useState<string | null>(null);
  const watcher = checked && seesDeliveryAlerts(account) ? userId : null;
  // FEAT-051 (SPEC-051-09): the bell, for the same people, on the same connection.
  const { news, alerted, received, read: readNews } = useTeamNews(watcher);
  const alerts = useDeliveryAlerts(watcher, received);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const closeAlerts = useCallback(() => setAlertsOpen(false), []);
  useEffect(() => alerted(alerts.alerts), [alerted, alerts.alerts]);
  const [newsOrder, setNewsOrder] = useState<{ id: string; code: string } | null>(null);
  const closeNewsOrder = useCallback(() => setNewsOrder(null), []);

  useEffect(() => {
    const user = getStoredUser();
    if (!hasAdminAccess(user)) {
      router.replace(`/login`);
      return;
    }
    const allowed = adminGroups(user);
    setRoles(user?.roles.join(' ') ?? '');
    setUserName(user?.fullName ?? null);
    setUserId(user?.id ?? null);
    // Support lands on the phone order screen, finance on the finance page:
    // the first page of their job. FEAT-034: nothing of the forbidden page renders (nor reads)
    // while the redirect runs — the Accueil read the orders for support before it.
    if (
      !isAllowedPath(
        pathname,
        allowed.flatMap((group) => group.items),
      )
    ) {
      setChecked(false);
      router.replace(firstAllowedHref(allowed) as Route);
      return;
    }
    setChecked(true);
  }, [router, pathname]);

  // R4, R6: only the counters of the pages the account sees; each one on its own, none on error.
  const readCounts = useCallback(() => {
    void readAdminCounts(api.admin, groups, (key, count) => {
      setCounts((current) => ({ ...current, [key]: count }));
      setReadKeys((current) => (current.has(key) ? current : new Set([...current, key])));
    });
  }, [groups]);

  // R5: read on opening and at every page change…
  useEffect(() => {
    if (checked) readCounts();
  }, [checked, pathname, readCounts]);

  // …and when the browser tab comes back. No timer.
  useEffect(() => {
    if (!checked) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') readCounts();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [checked, readCounts]);

  // « Ctrl K » or « ⌘ K »: known once in the browser.
  useEffect(() => {
    setShortcut(shortcutFor(navigator.platform || navigator.userAgent));
  }, []);

  // Another page: the search and the alerts' list do not stay open over it.
  useEffect(() => {
    setSearchOpen(false);
    setAlertsOpen(false);
    setNewsOrder(null);
  }, [pathname]);

  // SPEC-047-05 R1: the shortcut from any page, even in a field; on the open search it closes it;
  // while another window of the console is open (the security code, a confirmation) it does nothing.
  useEffect(() => {
    if (!checked || !canSearch || !shortcut) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (!isSearchShortcut(e, shortcut.mac)) return;
      if (searchOpen) {
        e.preventDefault();
        setSearchOpen(false);
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [checked, canSearch, shortcut, searchOpen]);

  function logout() {
    // FEAT-004: revoke server-side, then clear locally, then leave.
    void signOut().then(() => router.push('/login'));
  }

  if (!checked) return null; // avoids a flash of protected chrome before the redirect fires

  return (
    <AppShell
      logoSrc={logo}
      iconSrc={icon}
      appName="Admin"
      homeHref="/admin"
      groups={withCounts(groups, counts)}
      mid="sidebar"
      account={{ name: userName, role: accountRole(account), onSignOut: logout }}
      search={
        canSearch && shortcut
          ? {
              onOpen: () => setSearchOpen(true),
              shortcut: { label: shortcut.label, keys: shortcut.keys },
            }
          : undefined
      }
      bell={
        watcher
          ? {
              notices: teamNotices(news, alerts.now, setNewsOrder),
              note: TEAM_NEWS_NOTE,
              onRead: () => readNews(),
            }
          : undefined
      }
      // FEAT-047 (SPEC-047-06): « Vous êtes hors connexion » at the top of every page, in view.
      // FEAT-049 (SPEC-049-03 R1): under it, the delivery alerts.
      banner={
        <>
          <OfflineBanner />
          <DeliveryAlertsBar
            alerts={alerts}
            onOpen={() => {
              setAlertsOpen(true);
              // Seen there: the bell does not count them again.
              readNews(alerts.alerts.map((alert) => alert.key));
            }}
          />
        </>
      }
    >
      <Container className={cx(styles['main'])}>
        <StepUpProvider>
          <AdminCountsProvider value={shared}>{children}</AdminCountsProvider>
          {alertsOpen && (
            <DeliveryAlertsList alerts={alerts} fullAdmin={canSearch} onClose={closeAlerts} />
          )}
          {newsOrder && (
            <TeamNewsOrder
              key={newsOrder.id}
              order={newsOrder}
              fullAdmin={canSearch}
              onClose={closeNewsOrder}
              onCancelled={alerts.refresh}
            />
          )}
        </StepUpProvider>
      </Container>
      {canSearch && <SearchDialog open={searchOpen} onClose={closeSearch} />}
    </AppShell>
  );
}
