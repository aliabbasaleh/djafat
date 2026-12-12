'use client';

import type { ReactNode } from 'react';
import { cx } from '../utils/cx.js';
import { useMediaQuery, WIDE_QUERY } from '../utils/useMediaQuery.js';
import { Drawer } from './Drawer.js';
import { Modal } from './Modal.js';
import styles from './Overlay.module.css';

export interface AdaptiveDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly children: ReactNode;
  /** The buttons, last — within reach of a thumb on a phone. */
  readonly footer?: ReactNode;
  readonly className?: string | undefined;
}

/**
 * FEAT-032 (SPEC-032-03 R1, SPEC-032-04 R2, R4): a question that rises from the bottom of a phone or a tablet
 * (under 905 px) and is centred on a computer — the plan's rule « bottom sheets below 905 px, centred dialogs
 * above ». The focus trap, Escape and the backdrop are those of `Drawer` and `Modal`, which it renders.
 */
export function AdaptiveDialog({
  open,
  onClose,
  title,
  children,
  footer,
  className,
}: AdaptiveDialogProps) {
  const wide = useMediaQuery(WIDE_QUERY);
  const body = (
    <div className={styles['dialogBody']}>
      {children}
      {footer && <div className={styles['dialogFooter']}>{footer}</div>}
    </div>
  );
  return wide ? (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      className={cx(styles['adaptive'], className)}
    >
      {body}
    </Modal>
  ) : (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      side="bottom"
      className={cx(styles['adaptive'], className)}
    >
      {body}
    </Drawer>
  );
}
