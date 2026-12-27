'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  connectivityState,
  startConnectivity,
  subscribeConnectivity,
  type Connectivity,
} from '@djafat/sdk';
import { Icon } from '@djafat/ui';
import { api } from '@/lib/api';
import styles from './OfflineBanner.module.css';

const onServer = (): Connectivity => 'online';

/**
 * FEAT-047 (SPEC-047-06, F-82 for the console): « Vous êtes hors connexion.
 * Vérifiez votre réseau. » at the top of the console's pages while DJAFAT
 * cannot be reached, then « De nouveau en ligne » for 3 s — the site's words and
 * colours (FEAT-042). The layout puts it in the frame's `banner` place, which
 * stays in view; the status region is always there (empty when online), so both
 * messages are read out. Nothing is replayed (R5).
 */
export function OfflineBanner() {
  const state = useSyncExternalStore(subscribeConnectivity, connectivityState, onServer);
  // R4: a light check every 15 s while the banner shows and the page is visible (the SDK).
  useEffect(() => startConnectivity({ check: () => api.health() }), []);

  return (
    <div role="status">
      {state === 'offline' && (
        <p className={`${styles['message']} ${styles['offline']}`}>
          <Icon name="wifi-off" size={20} />
          Vous êtes hors connexion. Vérifiez votre réseau.
        </p>
      )}
      {state === 'back' && (
        <p className={`${styles['message']} ${styles['back']}`}>
          <Icon name="circle-check" size={20} />
          De nouveau en ligne
        </p>
      )}
    </div>
  );
}
