import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import { Screen } from '../../../components/Screen';
import { BigButton } from '../../../components/BigButton';
import { Badge } from '../../../components/Badge';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/auth-context';
import { useCourierLive } from '../../../lib/courier-live';
import { newIdempotencyKey } from '../../../lib/idempotency';
import { secondsRemaining, formatCountdown, formatMoney } from '../../../lib/format';

function salutation(): string {
  const hour = new Date().getHours();
  if (hour < 5) return 'Bonne nuit';
  if (hour < 18) return 'Bonjour';
  return 'Bonsoir';
}

/**
 * Home — online/offline (giant toggle) + incoming offer (docs/04 §4.7). One
 * primary action at a time: offline → "go online"; online & idle → "go
 * offline" + waiting message; an offer arrives → accept/refuse with a
 * countdown; an active delivery exists → a single button to resume it.
 * Realtime (`courier:{id}`) is a hint to refetch, never applied directly —
 * same discipline as every other realtime screen in this repo.
 *
 * FEAT-026 (SPEC-026-04 R2, R8): the first tab. Its data (profile, offer,
 * delivery in progress, the sign-up's state, the countdown's clock) is shared
 * with the bar above the tabs (`CourierLiveProvider`); « Déconnexion » moved
 * to Profil, « Gains » and « Mes papiers » to the tabs.
 */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { state, profile, offer, activeDelivery, now, reload: load } = useCourierLive();
  const [busy, setBusy] = useState(false);

  async function toggleOnline() {
    if (!profile) return;
    setBusy(true);
    try {
      await api.courier.setStatus(profile.status === 'online' ? 'offline' : 'online');
      await load();
    } catch {
      // Refetch surfaces the server's actual state (e.g. "cannot go offline with an active delivery").
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function respondToOffer(accept: boolean) {
    if (!offer) return;
    setBusy(true);
    try {
      const action = accept ? api.courier.offers.accept : api.courier.offers.reject;
      await action(offer.deliveryId, newIdempotencyKey());
      await load();
      if (accept) router.push('/delivery');
    } catch {
      await load();
    } finally {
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
        <BigButton label="Réessayer" onPress={() => void load()} />
      </Screen>
    );
  }

  const remaining = offer ? secondsRemaining(offer.expiresAt, now) : 0;

  return (
    <Screen scroll={false} tabbed>
      <View style={styles.header}>
        <Text style={styles.greeting}>
          {salutation()}
          {user?.fullName ? `, ${user.fullName}` : ''} 👋
        </Text>
      </View>

      {offer ? (
        <View style={styles.offerCard}>
          <Badge tone="info" label={`Nouvelle course — ${formatCountdown(remaining)}`} />
          {offer.context.customerIsNew && (
            <Badge tone="warning" label="Nouveau client — appelez-le avant de partir" />
          )}
          <Text style={styles.offerTitle}>{offer.context.restaurantName}</Text>
          <Text style={styles.offerDetail}>
            {offer.context.restaurantAddress ?? 'Adresse non renseignée'}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.offerLabel}>Livrer à</Text>
          <Text style={styles.offerDetail}>
            {offer.context.dropoffAddress ?? offer.context.dropoffLabel ?? 'Adresse non renseignée'}
          </Text>
          <View style={styles.offerFeeRow}>
            <Text style={styles.offerLabel}>Gain estimé</Text>
            <Text style={styles.offerFee}>{formatMoney(offer.context.courierFee)}</Text>
          </View>
          <View style={styles.offerActions}>
            <View style={styles.offerActionButton}>
              <BigButton
                label="Accepter"
                onPress={() => void respondToOffer(true)}
                disabled={busy || remaining === 0}
              />
            </View>
            <View style={styles.offerActionButton}>
              <BigButton
                label="Refuser"
                variant="danger"
                onPress={() => void respondToOffer(false)}
                disabled={busy}
              />
            </View>
          </View>
        </View>
      ) : activeDelivery ? (
        <View style={styles.centered}>
          <Badge tone="info" label="Livraison en cours" />
          <Text style={styles.offerTitle}>{activeDelivery.context?.restaurantName}</Text>
          <BigButton label="Reprendre la livraison" onPress={() => router.push('/delivery')} />
        </View>
      ) : (
        <View style={styles.centered}>
          <Badge
            tone={profile.status === 'online' ? 'success' : 'neutral'}
            label={profile.status === 'online' ? 'En ligne' : 'Hors ligne'}
          />
          {profile.status === 'online' && (
            <Text style={styles.subtle}>En attente d’une course…</Text>
          )}
          <BigButton
            label={profile.status === 'online' ? 'Passer hors ligne' : 'Passer en ligne'}
            variant={profile.status === 'online' ? 'secondary' : 'primary'}
            onPress={() => void toggleOnline()}
            loading={busy}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: tokens.space['6'],
  },
  greeting: { fontSize: tokens.type.size.h2, fontWeight: '700', color: tokens.color.text.primary },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: tokens.space['4'] },
  subtle: {
    fontSize: tokens.type.size.body,
    color: tokens.color.text.secondary,
    textAlign: 'center',
  },
  offerCard: {
    backgroundColor: tokens.color.bg.surface,
    borderRadius: tokens.radius.lg,
    padding: tokens.space['5'],
    gap: tokens.space['2'],
  },
  offerTitle: {
    fontSize: tokens.type.size.h1,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  offerLabel: {
    fontSize: tokens.type.size.label,
    color: tokens.color.text.muted,
    marginTop: tokens.space['2'],
  },
  offerDetail: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  divider: {
    height: 1,
    backgroundColor: tokens.color.border.default,
    marginVertical: tokens.space['2'],
  },
  offerFeeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: tokens.space['2'],
  },
  offerFee: { fontSize: tokens.type.size.h1, fontWeight: '700', color: tokens.color.text.brand },
  offerActions: { flexDirection: 'row', gap: tokens.space['3'], marginTop: tokens.space['4'] },
  offerActionButton: { flex: 1 },
});
