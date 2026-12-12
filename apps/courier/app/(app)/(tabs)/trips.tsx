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
import { tripsByDay, tripsNote } from '../../../lib/tabs';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * « Mes courses » (FEAT-026, SPEC-026-04 R3): the delivered courses of
 * `GET /couriers/me/earnings` by day, newest first — the list « Mes gains »
 * showed before the tabs. Read each time the tab opens. FEAT-033 (SPEC-033-06
 * R4, R5): each day headed by its number of courses and their total; a full
 * list (the last 50) says so at the end.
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
  const note = tripsNote(items);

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
          <View key={day.key} style={styles.card}>
            <View
              style={styles.dayHead}
              accessible
              accessibilityRole="header"
              accessibilityLabel={`${day.title}, ${day.summary}`}
            >
              <Text style={styles.day}>{day.title}</Text>
              <Text style={styles.summary}>{day.summary}</Text>
            </View>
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
      {state === 'ready' && note ? <Text style={styles.subtle}>{note}</Text> : null}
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
  dayHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    columnGap: tokens.space['3'],
    paddingBottom: tokens.space['2'],
    borderBottomWidth: 1,
    borderBottomColor: tokens.color.border.default,
  },
  day: { fontSize: tokens.type.size.body, fontWeight: '800', color: tokens.color.text.primary },
  summary: {
    fontSize: tokens.type.size.label,
    fontWeight: '700',
    color: tokens.color.text.secondary,
    fontVariant: ['tabular-nums'],
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.space['3'],
  },
  line: { flexShrink: 1, fontSize: 15, color: tokens.color.text.secondary },
  fee: { fontSize: 15, fontWeight: '700', color: tokens.color.text.primary },
});
