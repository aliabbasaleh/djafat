'use client';

import { useSyncExternalStore } from 'react';
import { connectivityState, subscribeConnectivity, type Connectivity } from '@djafat/sdk';
import { Icon, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import type { ConsoleSound } from '@/lib/console-orders';
import { liveView } from '@/lib/live';
import type { RealtimeStatus } from '@/lib/realtime';
import { soundView } from '@/lib/sound';
import styles from './SoundControl.module.css';

/** FEAT-032 (SPEC-032-02 R4): « Son activé » or « Son coupé » — on only when chosen AND allowed by the browser. */
export function SoundChip({ sound }: { readonly sound: ConsoleSound }) {
  const view = soundView(sound.chosen, sound.ready);
  return (
    <button
      type="button"
      className={cx(styles['chip'], view.on && styles['on'])}
      aria-pressed={view.on}
      onClick={() => sound.choose(!view.on)}
    >
      <Icon name={view.on ? 'volume-2' : 'volume-x'} size={20} />
      {view.label}
    </button>
  );
}

/** FEAT-032 (SPEC-032-02 R5): the line that says what is missed while the sound is off. */
export function SoundNotice({ sound }: { readonly sound: ConsoleSound }) {
  if (!soundView(sound.chosen, sound.ready).notice) return null;
  return (
    <div role="status" className={cx(styles['notice'])}>
      <Icon name="volume-x" size={20} />
      <span className={cx(styles['noticeText'])}>
        Son coupé : vous n’entendrez pas les nouvelles commandes.
      </span>
      <Button size="md" variant="secondary" onClick={() => sound.choose(true)}>
        Activer le son
      </Button>
    </div>
  );
}

const onServer = (): Connectivity => 'online';

/** SPEC-032-01 R8, SPEC-048-04 R5: the connection — « En direct » only while the orders arrive. */
export function LiveChip({ live }: { readonly live: RealtimeStatus }) {
  const connectivity = useSyncExternalStore(subscribeConnectivity, connectivityState, onServer);
  const view = liveView(live, connectivity);
  return (
    <span className={cx(styles['live'], view.on && styles['liveOn'])}>
      <span className={cx(styles['dot'])} aria-hidden="true" />
      {view.label}
    </span>
  );
}
