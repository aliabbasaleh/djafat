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
 * FEAT-048 (SPEC-048-04, F-82 for the restaurant console): « Hors connexion : les nouvelles
 * commandes n’arrivent pas. » at the top of the console's pages while DJAFAT cannot be reached,
 * then « De nouveau en ligne » for 3 s — the admin console's band, with the words that matter
 * here. The layout puts it in the frame's `banner` place, which stays in view; the status region
 * is always there (empty when online), so both messages are read out. No sound: the ringing stays
 * a new order's (R4).
 */
export function OfflineBanner() {
  const state = useSyncExternalStore(subscribeConnectivity, connectivityState, onServer);
  // R1: a light check every 15 s while the banner shows and the page is visible (the SDK).
  useEffect(() => startConnectivity({ check: () => api.health() }), []);

  return (
    <div role="status">
      {state === 'offline' && (
        <p className={`${styles['message']} ${styles['offline']}`}>
          <Icon name="wifi-off" size={20} />
          Hors connexion : les nouvelles commandes n’arrivent pas. Vérifiez votre réseau.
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
