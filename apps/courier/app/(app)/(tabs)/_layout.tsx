import { Redirect, Tabs } from 'expo-router';
import { CourierTabBar } from '../../../components/CourierTabBar';
import { CourierLiveProvider, useCourierLive } from '../../../lib/courier-live';

/**
 * The courier app's four tabs (FEAT-026, SPEC-026-04): Accueil, Courses, Gains, Profil, with the
 * bar that keeps a course in view. The delivery, the papers and the sign-up to finish stay full
 * screen, outside the tabs (SC08). The data the Accueil and the bar share is loaded once here.
 */
export default function TabsLayout() {
  return (
    <CourierLiveProvider>
      <CourierTabs />
    </CourierLiveProvider>
  );
}

function CourierTabs() {
  const { application } = useCourierLive();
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
