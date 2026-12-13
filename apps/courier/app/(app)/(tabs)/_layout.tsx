import { useCallback, useRef } from 'react';
import { Redirect, Tabs, useFocusEffect } from 'expo-router';
import { CourierTabBar } from '../../../components/CourierTabBar';
import { useCourierLive } from '../../../lib/courier-live';

/**
 * The courier app's four tabs (FEAT-026, SPEC-026-04): Accueil, Courses, Gains, Profil, with the
 * bar that keeps a delivery in view. The delivery, the papers and the sign-up to finish stay full
 * screen, outside the tabs (SC08). The data they share comes from `app/(app)/_layout.tsx`
 * (FEAT-033): read again each time the tabs come back in front (from the delivery, the papers),
 * so what changed meanwhile shows at once (R8).
 */
export default function TabsLayout() {
  const { application, reload } = useCourierLive();
  // The provider reads once at the app's opening: the first focus does not read again.
  const firstFocus = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void reload();
    }, [reload]),
  );

  // R9 (FEAT-022, SPEC-022-06 R5): a sign-up DJAFAT has not approved yet opens its steps.
  if (application && application.status !== 'approved') return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(props) => <CourierTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="trips" />
      <Tabs.Screen name="earnings" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
