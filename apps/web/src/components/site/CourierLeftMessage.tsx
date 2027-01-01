'use client';

import { useEffect } from 'react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useToast } from '@djafat/ui';
import { onCourierLeft } from '@/lib/courier-left';

/** Long enough to be read while doing something else; one touch on « Suivre » is one too. */
const SHOWN_MS = 12_000;

/**
 * FEAT-051 (SPEC-051-05, F-11): « Le livreur est parti avec votre commande » over any page, with
 * « Suivre ». Said when the person is there: on another tab, it waits for them to come back.
 */
export function CourierLeftMessage() {
  const { show } = useToast();
  const router = useRouter();

  useEffect(() => {
    let waiting: string | null = null;
    const say = (orderId: string) => {
      if (document.visibilityState !== 'visible') {
        waiting = orderId;
        return;
      }
      waiting = null;
      show('Le livreur est parti avec votre commande.', {
        key: 'courier-left',
        durationMs: SHOWN_MS,
        action: {
          label: 'Suivre',
          onAction: () => router.push(`/commandes/${encodeURIComponent(orderId)}` as Route),
        },
      });
    };
    const onVisible = () => {
      if (waiting) say(waiting);
    };
    const stop = onCourierLeft(say);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [show, router]);

  return null;
}
