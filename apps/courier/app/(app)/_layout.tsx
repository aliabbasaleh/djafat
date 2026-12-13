import { Redirect, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { OfferLayer } from '../../components/OfferScreen';
import { useAuth } from '../../lib/auth-context';
import { CourierLiveProvider } from '../../lib/courier-live';

/**
 * The gate for every `/(app)/**` screen — mirrors `apps/restaurant`'s `RestaurantLayout` (Bloc
 * 10): deny-by-default, redirect to login when the session is absent. Declarative — `state` alone
 * drives the redirect, no effect needed.
 *
 * FEAT-033 (SPEC-033-02 R1, SPEC-033-03): the courier's live data for every screen, and the offer
 * over them all — full screen, ringing until it is answered (FEAT-033-Q25).
 */
export default function AppLayout() {
  const { state } = useAuth();

  if (state === 'loading') return null;
  if (state !== 'signed-in') return <Redirect href="/(auth)/login" />;

  return (
    <CourierLiveProvider>
      <View style={styles.fill}>
        <Stack screenOptions={{ headerShown: false }} />
        <OfferLayer />
      </View>
    </CourierLiveProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
