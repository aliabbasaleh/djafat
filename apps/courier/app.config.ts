import type { ExpoConfig } from 'expo/config';

/**
 * Expo config for the courier binary (Bloc 11, docs/04 §4.7, §57 "Même
 * socle Expo, deux binaires"). Location permission text is the courier-
 * specific one `apps/mobile`'s own app.config.ts comment anticipated
 * ("location Always for the courier build") — `apps/mobile` never needs it.
 *
 * Deliberately NOT requesting "Always" (background) location here: this
 * bloc ships FOREGROUND-only tracking (`lib/location.ts`) — see its doc
 * comment for why `expo-task-manager`'s background task is listed as debt,
 * not wired. Asking the OS/store for an "Always" permission the app never
 * actually uses would be worse than asking for the narrower one it does.
 */
const config: ExpoConfig = {
  name: 'DJAFAT Livreur',
  slug: 'djafat-courier',
  scheme: 'djafat-courier',
  version: '0.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  // FEAT-025 (SPEC-025-02 R11): djafat/icon.png as it is, on white; no Android
  // adaptive icon, so round launchers show the whole « D » (check: FEAT-025-Q07).
  icon: '../../djafat/icon.png',
  splash: { image: '../../djafat/icon.png', resizeMode: 'contain', backgroundColor: '#FFFFFF' },
  newArchEnabled: true,
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.djafat.courier',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'DJAFAT utilise votre position pour vous proposer des courses à proximité et guider le client pendant une livraison.',
    },
  },
  android: {
    package: 'com.djafat.courier',
    // FEAT-033 (SPEC-033-03 R4): VIBRATE, so an offer makes the phone vibrate until it is answered.
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'CAMERA', 'VIBRATE'],
    // FEAT-033-Q18: expo-audio's own manifest asks for the microphone; the app only plays a chime.
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  plugins: [
    'expo-router',
    // FEAT-033 (SPEC-033-03): the offer's chime; no microphone (no NSMicrophoneUsageDescription).
    ['expo-audio', { microphonePermission: false }],
    // FEAT-022 (SPEC-022-06 R2): the papers of the courier's application, taken
    // with the camera or picked from the gallery.
    [
      'expo-image-picker',
      {
        photosPermission:
          'DJAFAT Livreur utilise vos photos pour votre dossier : visage, pièce d’identité, permis et papiers du véhicule.',
        cameraPermission:
          'DJAFAT Livreur utilise l’appareil photo pour photographier votre visage et vos papiers.',
        microphonePermission: false,
      },
    ],
  ],
  // The browser version's tab icon (FEAT-013 build:web).
  web: { favicon: '../../djafat/icon.png' },
  extra: {
    apiBaseUrl: process.env['EXPO_PUBLIC_API_BASE_URL'] ?? 'http://localhost:3001/v1',
    // FEAT-029 (SPEC-029-01 R4): DJAFAT's WhatsApp number for the sign-in help line ('' = no line).
    orderNumber: process.env['EXPO_PUBLIC_DJAFAT_ORDER_NUMBER'] ?? '',
    // FEAT-051 (SPEC-051-02 R1): the number « Appeler DJAFAT » dials ('' = the order number above).
    callNumber: process.env['EXPO_PUBLIC_DJAFAT_CALL_NUMBER'] ?? '',
    router: { origin: false },
  },
  experiments: { typedRoutes: true },
};

export default config;
