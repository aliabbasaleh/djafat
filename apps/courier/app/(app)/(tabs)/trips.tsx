import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { CourierEarnings } from '@djafat/sdk';
import { ApiClientError } from '@djafat/sdk';
import { Screen } from '../../../components/Screen';
import { BigButton } from '../../../components/BigButton';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/auth-context';
import { tripsByDay } from '../../../lib/tabs';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * « Mes courses » (FEAT-026, SPEC-026-04 R3): the delivered courses of
 * `GET /couriers/me/earnings` by day, newest first, each day headed by its
 * number of courses — the list « Mes gains » showed before the tabs. Read each
 * time the tab opens.
 */
export default function TripsScreen() {
  const { signOut } = useAuth();
  const [state, setState] = useState<LoadState>('loading');
  const [items, setItems] = useState<CourierEarnings['items']>([]);

  const load = useCallback(async () => {
    try {
      const earnings = await api.courier.getEarnings();
      setItems(earnings.items);
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        await signOut();
        return;
      }
      setState('error');
    }
  }, [signOut]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const days = tripsByDay(items, Date.now());

  return (
    <Screen tabbed>
      <Text style={styles.title}>Mes courses</Text>

      {state === 'loading' && <Text style={styles.subtle}>Chargement…</Text>}
      {state === 'error' && (
        <>
          <Text style={styles.subtle}>Connexion au serveur impossible.</Text>
          <BigButton label="Réessayer" onPress={() => void load()} />
        </>
      )}

      {state === 'ready' && days.length === 0 && (
        <Text style={styles.subtle}>Aucune course livrée pour le moment.</Text>
      )}
      {state === 'ready' &&
        days.map((day) => (
          <View key={day.heading} style={styles.card}>
            <Text style={styles.day} accessibilityRole="header">
              {day.heading}
            </Text>
            {day.trips.map((trip) => (
              <View key={trip.id} style={styles.row}>
                <Text style={styles.line}>
                  {trip.time} · {trip.restaurant}
                  {trip.quartier ? ` → ${trip.quartier}` : ''}
                </Text>
                <Text style={styles.fee}>{trip.fee}</Text>
              </View>
            ))}
          </View>
        ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: tokens.type.size.h1,
    fontWeight: '700',
    color: tokens.color.text.primary,
    marginBottom: tokens.space['4'],
  },
  subtle: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  card: {
    backgroundColor: tokens.color.bg.surface,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.lg,
    paddingVertical: 14,
    paddingHorizontal: tokens.space['4'],
    marginBottom: tokens.space['3'],
    gap: 10,
  },
  day: { fontSize: 14, fontWeight: '700', color: tokens.color.text.secondary },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.space['3'],
  },
  line: { flexShrink: 1, fontSize: 15, color: tokens.color.text.secondary },
  fee: { fontSize: 15, fontWeight: '700', color: tokens.color.text.primary },
});
