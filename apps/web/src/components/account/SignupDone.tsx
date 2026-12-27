'use client';

import { useEffect, useRef } from 'react';
import { PageLink as Link } from '@djafat/ui';
import { SuccessCheck, Text } from '@djafat/ui';
import { appUrl } from '@/lib/api';
import { signupDoneText, signupDoneTitle } from '@/lib/account';
import styles from './account.module.css';

/**
 * After the right code, for a restaurant (SPEC-022-03 R4, FEAT-022-VIS03): what
 * to complete, and where. The session is already open on the site; the welcome
 * e-mail says it again. FEAT-029 (SPEC-029-04 R8): the green check first, the
 * title without its emoji (the Expo app still shows `signupDoneText` as it is).
 * FEAT-046 (SPEC-046-03 R4): no courier's variant any more — the courier signs
 * up in the courier app, which has its own « Compte livreur créé ».
 */
export function SignupDone({ restaurantName }: { readonly restaurantName: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const done = signupDoneText('restaurant', restaurantName);
  const target = appUrl('restaurant');

  return (
    <div className={styles['panel']}>
      <SuccessCheck text="Compte créé" />
      <h2 ref={title} tabIndex={-1} className={styles['stepTitle']}>
        {signupDoneTitle(restaurantName)}
      </h2>
      <Text>{done.text}</Text>
      <Text tone="secondary">Un e-mail « Bienvenue sur DJAFAT » vous rappelle ces étapes.</Text>
      {target && (
        <a className={styles['primaryLink']} href={target}>
          {done.action}
        </a>
      )}
      <Link className={styles['linkButton']} href="/">
        Aller à l’accueil
      </Link>
    </div>
  );
}
