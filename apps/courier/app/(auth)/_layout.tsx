import { Stack } from 'expo-router';

/** FEAT-055: the sign-in and the sign-up are one card with a switch: no page slides in between. */
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="signup" options={{ animation: 'fade' }} />
    </Stack>
  );
}
