import { useEffect, useState, type ReactNode } from 'react';
import { Redirect, Stack } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { OfferLayer } from '../../components/OfferScreen';
import { OfflineBanner } from '../../components/OfflineBanner';
import { useAuth } from '../../lib/auth-context';
import { startCourierConnectivity, useConnectivity } from '../../lib/connectivity';
import { CourierLiveProvider } from '../../lib/courier-live';

/**
 * The gate for every `/(app)/**` screen — mirrors `apps/restaurant`'s `RestaurantLayout` (Bloc
 * 10): deny-by-default, redirect to login when the session is absent. Declarative — `state` alone
 * drives the redirect, no effect needed.
 *
 * FEAT-033 (SPEC-033-02 R1, SPEC-033-03): the courier's live data for every screen, and the offer
 * over them all — full screen, ringing until it is answered (FEAT-033-Q25).
 *
 * FEAT-052 (SPEC-052-05): every screen fills the window — phone, tablet, computer — where a wide
 * browser used to show a column of 480 px (SPEC-026-04 R10).
 *
 * In a browser, the screens come one render after the gate. Arriving from `/` or from the sign-in,
 * expo-router 5 writes the address while they are not mounted yet: it reads only the first level of
 * `(app)/(tabs)/home` and takes the folder's first tab, so the address said « /earnings » under the
 * home and a refresh opened « Gains ». Mounted after the gate, they make it write the address again.
 */
export default function AppLayout() {
  const { state } = useAuth();
  const [gateShown, setGateShown] = useState(Platform.OS !== 'web');
  useEffect(() => setGateShown(true), []);

  if (state === 'loading' || !gateShown) return null;
  if (state !== 'signed-in') return <Redirect href="/(auth)/login" />;

  return (
    <CourierLiveProvider>
      <View style={styles.fill}>
        <ConnectionShell>
          <Stack screenOptions={{ headerShown: false }} />
          <OfferLayer />
        </ConnectionShell>
      </View>
    </CourierLiveProvider>
  );
}

/**
 * FEAT-046 (SPEC-046-05 R4, FEAT-046-Q24): the offline banner above the screens and the offer —
 * an offer does not cover it, and it covers nothing. It takes the phone's top inset; while it
 * shows, the screens below get a top inset of 0, so no second margin.
 */
function ConnectionShell({ children }: { readonly children: ReactNode }) {
  const connection = useConnectivity();
  const insets = useSafeAreaInsets();
  useEffect(() => startCourierConnectivity(), []);
  const showing = connection !== 'online';
  return (
    <>
      <OfflineBanner state={connection} topInset={insets.top} />
      <SafeAreaInsetsContext.Provider value={showing ? { ...insets, top: 0 } : insets}>
        <View style={styles.fill}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
