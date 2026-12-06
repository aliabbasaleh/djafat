import type { ReactNode } from 'react';
import { cx } from '../utils/cx.js';
import styles from './Auth.module.css';

/**
 * FEAT-029 (SPEC-029-04 R7): a step that arrives — it slides in by 12 px and
 * fades in, in 0.2 s; not at all when the device asks for less motion. The
 * parent gives it a new `key` for each step, so each one plays it once.
 */
export function StepIn({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string | undefined;
}) {
  return <div className={cx(styles['stepIn'], className)}>{children}</div>;
}
