import { BrandLogo, Skeleton, VisuallyHidden } from '@djafat/ui';
import { logo } from '@/components/brand';
import styles from './ConsoleLoading.module.css';

/**
 * FEAT-039 (F-79): what the console shows until its code has checked the session — sent in the
 * server's first answer, so a phone on slow 3G no longer sees a blank page for about 9 s. Neutral on
 * purpose: no menu, no name, no data (the server cannot know who is signed in; someone who isn't
 * goes on to the sign-in page, as before).
 */
export function ConsoleLoading() {
  return (
    <div className={styles['loading']} role="status">
      <div className={styles['bar']}>
        <BrandLogo src={logo} height={28} priority />
      </div>
      <div className={styles['body']} aria-hidden="true">
        <Skeleton height={28} width="45%" />
        <Skeleton height={20} width="70%" />
        <Skeleton height={88} radius="12px" />
        <Skeleton height={88} radius="12px" />
        <Skeleton height={88} radius="12px" />
      </div>
      <VisuallyHidden>Chargement de la console…</VisuallyHidden>
    </div>
  );
}
