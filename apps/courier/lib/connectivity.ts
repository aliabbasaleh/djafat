import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import {
  connectivityState,
  startConnectivity,
  subscribeConnectivity,
  type Connectivity,
  type ConnectivityVisibility,
} from '@djafat/sdk';
import { api } from './api';

/** FEAT-046 (SPEC-046-05 R4): the banner's words while DJAFAT cannot be reached. */
export const OFFLINE_TEXT =
  'Hors connexion : aucune course ne peut vous arriver. Vérifiez votre connexion.';
/** SPEC-046-05 R5: for 3 s once an answer arrives again. */
export const BACK_TEXT = 'De nouveau en ligne';

/** On a phone the app is on screen unless it went to the background (`AppState`). */
const appStateVisibility: ConnectivityVisibility = {
  isVisible: () => AppState.currentState !== 'background',
  subscribe: (onChange) => {
    const subscription = AppState.addEventListener('change', onChange);
    return () => subscription.remove();
  },
};

/**
 * SPEC-046-05 R5, R7: the SDK's watch of the connection (the site's, FEAT-042), checked with
 * `GET /health` every 15 s while cut off and on screen. A browser has its document and its
 * `online`/`offline` events; a phone has `AppState`, and only the requests' answers.
 */
export function startCourierConnectivity(): () => void {
  return startConnectivity({
    check: () => api.health(),
    ...(Platform.OS === 'web' ? {} : { visibility: appStateVisibility }),
  });
}

/** The connection's state for a component: `online`, `offline` or `back`. */
export function useConnectivity(): Connectivity {
  return useSyncExternalStore(subscribeConnectivity, connectivityState, connectivityState);
}
