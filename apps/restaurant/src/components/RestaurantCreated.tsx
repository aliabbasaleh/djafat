'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Stack, SuccessCheck, Text, cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { HOME_PATH, SIGNUP_TEXTS, createdText } from '@/lib/signup';
import styles from './Signup.module.css';

/** FEAT-048 (SPEC-048-01 R8): « Compte restaurant créé », then the restaurant's five steps. */
export function RestaurantCreated({ name }: { readonly name: string }) {
  const router = useRouter();
  const title = useRef<HTMLDivElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <Stack gap="md">
      <div ref={title} tabIndex={-1} className={cx(styles['focusTarget'])}>
        <SuccessCheck text={SIGNUP_TEXTS.created} />
      </div>
      <Text tone="secondary">{createdText(name)}</Text>
      <Button type="button" fullWidth onClick={() => router.push(HOME_PATH)}>
        {SIGNUP_TEXTS.complete}
      </Button>
    </Stack>
  );
}
