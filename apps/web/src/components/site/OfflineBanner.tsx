'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { Icon } from '@djafat/ui';
import { api } from '@/lib/api';
import {
  connectivityState,
  startConnectivity,
  subscribeConnectivity,
  type Connectivity,
} from '@/lib/connectivity';
import styles from './OfflineBanner.module.css';

const onServer = (): Connectivity => 'online';

/**
 * FEAT-042 (SPEC-042-03): « Vous êtes hors connexion. Vérifiez votre réseau. » under the site's
 * bar while DJAFAT cannot be reached, then « De nouveau en ligne » for 3 s. The status region is
 * always there (empty when online), so both messages are read out. It promises no automatic retry
 * (FEAT-042-Q07): nothing is replayed.
 */
export function OfflineBanner() {
  const state = useSyncExternalStore(subscribeConnectivity, connectivityState, onServer);
  useEffect(() => startConnectivity({ check: () => api.health() }), []);

  return (
    <div role="status" className={styles['region']}>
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
