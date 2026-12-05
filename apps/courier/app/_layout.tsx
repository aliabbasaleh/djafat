import { Stack } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { tokens } from '@djafat/tokens';
import { AuthProvider } from '../lib/auth-context';

/**
 * Root navigation shell (Bloc 11, docs/04 §4.9). `AuthProvider` loads the persisted session once; `(auth)`/`(app)` groups each gate on it themselves (same split as `(app)/_layout.tsx` below).
 *
 * FEAT-026 (SPEC-026-04 R10): in a wide browser the app is a centred column of 480 px at most, tabs included.
 */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <View style={styles.page}>
          <View style={[styles.app, Platform.OS === 'web' && styles.column]}>
            <Stack screenOptions={{ headerShown: false }} />
          </View>
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.color.bg.canvas },
  app: { flex: 1, width: '100%' },
  column: { maxWidth: 480, alignSelf: 'center' },
});
