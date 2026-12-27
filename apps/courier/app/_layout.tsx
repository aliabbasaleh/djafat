import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { tokens } from '@djafat/tokens';
import { AuthProvider } from '../lib/auth-context';

/**
 * Root navigation shell (Bloc 11, docs/04 §4.9). `AuthProvider` loads the persisted session once; `(auth)`/`(app)` groups each gate on it themselves (same split as `(app)/_layout.tsx` below).
 *
 * FEAT-026 (SPEC-026-04 R10): in a wide browser the signed-in app is a centred column of 480 px at
 * most, tabs included — drawn by `(app)/_layout.tsx` since FEAT-046 (FEAT-046-Q32): the sign-in
 * and the sign-up fill the window with their two panes (SPEC-029-01 R1).
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <View style={styles.page}>
          <Stack screenOptions={{ headerShown: false }} />
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.color.bg.canvas },
});
