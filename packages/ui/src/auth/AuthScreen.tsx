import type { ReactNode } from 'react';
import { cx } from '../utils/cx.js';
import styles from './Auth.module.css';

export interface AuthScreenProps {
  /**
   * The photo, drawn by the application (`next/image` with `fill`, or an
   * `<img>`), decorative: `alt=""`. Shown from 905 px only.
   */
  readonly photo: ReactNode;
  /** The sentence on the photo (SPEC-029-01 R1). */
  readonly caption: { readonly title: string; readonly text?: string };
  /**
   * `page`: a console or the courier app, the screen fills the window.
   * `embedded`: the customer site, a card under the site bar.
   */
  readonly variant?: 'page' | 'embedded';
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * FEAT-029 (SPEC-029-01 R1, R2): the same sign-in layout for the site, the
 * consoles and the courier app — under 905 px the form alone; from 905 px the
 * photo and its sentence on the left, the form on white on the right.
 */
export function AuthScreen({
  photo,
  caption,
  variant = 'page',
  children,
  className,
}: AuthScreenProps) {
  return (
    <div className={cx(styles['screen'], styles[variant], className)}>
      <div className={styles['photo']}>
        <div className={styles['photoImage']}>{photo}</div>
        <div className={styles['caption']}>
          <p className={styles['captionTitle']}>{caption.title}</p>
          {caption.text && <p className={styles['captionText']}>{caption.text}</p>}
        </div>
      </div>
      <div className={styles['form']}>{children}</div>
    </div>
  );
}
