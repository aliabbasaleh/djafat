import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';

/** FEAT-055: the sign-in and the sign-up are one card with a switch: no page slides in between. */
export default function AuthLayout() {
  useFirstPageKept();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="signup" options={{ animation: 'fade' }} />
    </Stack>
  );
}

/**
 * FEAT-055 (SPEC-055-01 R11): in a browser, the terms opened from a form and the browser's own
 * « Back » bring that form back as it was. The router writes the first page of a visit in its
 * history before its screens exist: coming back to it built a new, empty form. Setting no parameter
 * changes nothing on the page and has the router write it again, complete.
 */
function useFirstPageKept() {
  const router = useRouter();
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    // After the router's own first record, made once this page is mounted.
    const timer = setTimeout(() => router.setParams({}), 0);
    return () => clearTimeout(timer);
  }, [router]);
}
