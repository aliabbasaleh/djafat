import type { ReactNode } from 'react';
import styles from './Auth.module.css';

/** FEAT-055 (SPEC-055-01 R6): two short fields side by side from 600 px, one under the other below. */
export function AuthPair({ children }: { readonly children: ReactNode }) {
  return <div className={styles['pair']}>{children}</div>;
}
