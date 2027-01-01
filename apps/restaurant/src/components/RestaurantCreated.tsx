'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { welcomeView } from '@djafat/sdk';
import { Icon, SuccessCheck, Text, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { getStoredUser } from '@/lib/auth-storage';
import { HOME_PATH, SIGNUP_TEXTS, createdText } from '@/lib/signup';
import styles from './Welcome.module.css';

/**
 * FEAT-048 (SPEC-048-01 R8): « Compte restaurant créé », then the restaurant's five steps. FEAT-052
 * (SPEC-052-02): a welcome — the person greeted by their first name, and what comes next, in three
 * steps, before « Compléter mon dossier ».
 */
export function RestaurantCreated({ name }: { readonly name: string }) {
  const router = useRouter();
  const title = useRef<HTMLDivElement>(null);
  useEffect(() => title.current?.focus(), []);
  // The session was just kept in this browser: the account's own name.
  const [view] = useState(() => welcomeView('restaurant', getStoredUser()?.fullName));
  return (
    <div className={cx(styles['welcome'])}>
      <span className={cx(styles['seal'])}>
        <Icon name="store" size={24} />
      </span>
      <div ref={title} tabIndex={-1} className={cx(styles['created'])}>
        <SuccessCheck text={SIGNUP_TEXTS.created} />
      </div>
      <p className={cx(styles['greeting'])}>{view.greeting}</p>
      <Text tone="secondary">{createdText(name)}</Text>
      <ol className={cx(styles['steps'])} aria-label="Et maintenant">
        {view.steps.map((step, index) => (
          <li key={step.title} className={cx(styles['step'])}>
            <span className={cx(styles['number'])} aria-hidden="true">
              {index + 1}
            </span>
            <span className={cx(styles['stepBody'])}>
              <strong>{step.title}</strong>
              <span className={cx(styles['stepText'])}>{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <Button type="button" fullWidth onClick={() => router.push(HOME_PATH)}>
        {SIGNUP_TEXTS.complete}
      </Button>
    </div>
  );
}
