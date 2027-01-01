import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { CourierCashStatus, CourierEarnings } from '@djafat/sdk';
import { Columns } from '../../../components/Page';
import { Screen } from '../../../components/Screen';
import { BigButton } from '../../../components/BigButton';
import { CashBanner } from '../../../components/CashBanner';
import { ContactDjafat } from '../../../components/ContactDjafat';
import { Icon } from '../../../components/Icon';
import { OnlineSwitch } from '../../../components/OnlineSwitch';
import { StatTile } from '../../../components/StatTile';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/auth-context';
import { useCourierLive } from '../../../lib/courier-live';
import { HOME_CASH_REFRESH_MS, homeCashBanner } from '../../../lib/cash';
import { statusErrorMessage } from '../../../lib/errors';
import { afterFailedRead, homeView, switchTarget } from '../../../lib/home';

function salutation(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'Bonne nuit';
  if (hour < 18) return 'Bonjour';
  return 'Bonsoir';
}

/**
 * The Accueil (FEAT-033, SPEC-033-01): the greeting, the delivery in progress first, the big
 * « En ligne » switch, the wait, and the day in two tiles. An offer covers it (SPEC-033-02,
 * `components/OfferScreen.tsx`). Its data (profile, delivery in progress) is shared with the bar
 * above the tabs (`CourierLiveProvider`); the day's figures are read each time it opens — reading
 * the earnings is heavier than the state (R3). FEAT-052 (SPEC-052-05 R3): with enough room, the day's
 * tiles stand beside the switch.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { state, profile, activeDelivery, reload } = useCourierLive();
  const [today, setToday] = useState<CourierEarnings['today'] | null>(null);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // FEAT-035 (SPEC-035-04 R2, R3): the cash held, read on focus then every 60 s; null when unread.
  const [cash, setCash] = useState<CourierCashStatus | null>(null);

  useFocusEffect(
    useCallback(() => {
      let current = true;
      // FEAT-046 (SPEC-046-05 R1): no answer at all keeps the last figures.
      const read = () =>
        api.courier.getCash().then(
          (status) => current && setCash(status),
          (err: unknown) => current && setCash((last) => afterFailedRead(last, err)),
        );
      void read();
      const timer = setInterval(() => void read(), HOME_CASH_REFRESH_MS);
      return () => {
        current = false;
        clearInterval(timer);
      };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      let current = true;
      api.courier.getEarnings().then(
        (earnings) => current && setToday(earnings.today),
        (err: unknown) => current && setToday((last) => afterFailedRead(last, err)),
      );
      return () => {
        current = false;
      };
    }, []),
  );

  async function toggleOnline(target: 'online' | 'offline') {
    setBusy(true);
    setRefusal(null);
    try {
      await api.courier.setStatus(target);
    } catch (err) {
      // R7: the server's reason, then the state read again.
      // Plan F-52: the server's reason, in French from its code.
      setRefusal(statusErrorMessage(err));
    } finally {
      await reload();
      setBusy(false);
    }
  }

  if (state === 'loading') {
    return (
      <Screen scroll={false} tabbed>
        <Text style={styles.subtle}>Chargement…</Text>
      </Screen>
    );
  }
  if (state === 'error' || !profile) {
    return (
      <Screen scroll={false} tabbed>
        <Text style={styles.subtle}>Connexion au serveur impossible.</Text>
        <BigButton label="Réessayer" onPress={() => void reload()} />
      </Screen>
    );
  }

  const view = homeView(profile, activeDelivery, today);
  const cashBanner = homeCashBanner(cash);

  return (
    <Screen tabbed>
      <Text style={styles.greeting} accessibilityRole="header">
        {salutation()}
        {user?.fullName ? `, ${user.fullName}` : ''} 👋
      </Text>

      {cashBanner ? (
        <CashBanner banner={cashBanner} onOpenGains={() => router.push('/earnings')} />
      ) : null}

      <Columns
        main={
          <>
            {view.delivery ? (
              <View style={styles.delivery}>
                <View style={styles.deliveryHead}>
                  <Icon name="route" size={20} color={tokens.color.brand.onPrimary} />
                  <Text style={styles.deliveryTitle}>{view.delivery.title}</Text>
                </View>
                <Text style={styles.deliveryRoute}>{view.delivery.route}</Text>
                <BigButton
                  label={view.delivery.action}
                  variant="secondary"
                  onPress={() => router.push('/delivery')}
                />
              </View>
            ) : null}

            <OnlineSwitch
              on={view.switchOn}
              label={view.switchLabel}
              enabled={view.switchEnabled}
              busy={busy}
              note={refusal ?? view.switchNote}
              onToggle={() => void toggleOnline(switchTarget(view))}
            />
            {/* FEAT-051 (SPEC-051-02 R2): « Compte suspendu : contactez DJAFAT », and how. */}
            {profile.status === 'suspended' ? <ContactDjafat /> : null}

            {/* SPEC-035-04 R7: blocked, the band replaces « En attente de commandes » (it would say the opposite). */}
            {view.waiting && cashBanner?.kind !== 'blocked' ? (
              <View style={[styles.waiting, view.waiting.title ? styles.waitingOn : null]}>
                {view.waiting.title ? (
                  <View style={styles.waitingHead}>
                    <Icon name="bell" size={20} color={tokens.color.text.primary} />
                    <Text style={styles.waitingTitle}>{view.waiting.title}</Text>
                  </View>
                ) : null}
                <Text style={styles.waitingText}>{view.waiting.text}</Text>
              </View>
            ) : null}
          </>
        }
        side={
          <View style={styles.tiles}>
            <StatTile label={view.tiles.count.label} value={view.tiles.count.value} />
            <StatTile label={view.tiles.amount.label} value={view.tiles.amount.value} />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: {
    fontSize: tokens.type.size.h2,
    fontWeight: '700',
    color: tokens.color.text.primary,
    marginBottom: tokens.space['4'],
  },
  subtle: {
    fontSize: tokens.type.size.body,
    color: tokens.color.text.secondary,
    textAlign: 'center',
  },
  delivery: {
    gap: tokens.space['2'],
    padding: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.brand.primary,
  },
  deliveryHead: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['2'] },
  deliveryTitle: {
    fontSize: tokens.type.size.body,
    fontWeight: '800',
    color: tokens.color.brand.onPrimary,
  },
  deliveryRoute: {
    fontSize: 18,
    fontWeight: '700',
    color: tokens.color.brand.onPrimary,
    marginBottom: tokens.space['1'],
  },
  waiting: {
    gap: tokens.space['1'],
    padding: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  waitingOn: { borderStyle: 'dashed', borderColor: tokens.color.border.strong },
  waitingHead: { flexDirection: 'row', alignItems: 'center', gap: tokens.space['2'] },
  waitingTitle: { fontSize: 18, fontWeight: '700', color: tokens.color.text.primary },
  waitingText: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  tiles: { flexDirection: 'row', gap: tokens.space['3'] },
});
