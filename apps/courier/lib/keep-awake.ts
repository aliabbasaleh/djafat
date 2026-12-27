import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { AppState } from 'react-native';
import type { ScreenLock } from './screen-keeper';

/** The app's own tag: releasing it never touches a lock taken by someone else. */
const TAG = 'djafat-courier-working';

/**
 * FEAT-046 (SPEC-046-04 R1, R2): on a phone, `expo-keep-awake` (on Android the window's
 * `FLAG_KEEP_SCREEN_ON`). Taking it again with the same tag changes nothing, so it is simply
 * taken again each time the app is back in front (a refused take, the app not in front, is
 * redone then). The browser version is `keep-awake.web.ts`.
 */
export function screenLock(): ScreenLock {
  return {
    take: () => activateKeepAwakeAsync(TAG),
    release: () => deactivateKeepAwake(TAG),
    onReturn(callback) {
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') callback();
      });
      return () => subscription.remove();
    },
  };
}
