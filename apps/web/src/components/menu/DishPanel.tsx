'use client';

import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { AdaptiveDialog } from '@djafat/ui';
import { DishPanelContext } from './DishPanelContext';
import styles from './Menu.module.css';

/**
 * FEAT-041 (SPEC-041-02 point 2, SPEC-041-02-SC05): a dish opened from the menu, over it — from the
 * bottom under 905 px, centred above (`AdaptiveDialog`: focus kept inside, Escape, the cross or a
 * touch beside close it). The address is the dish's; closing goes back in the history, so the
 * menu comes back where it was, and the browser's back button closes it too.
 */
export function DishPanel({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const closing = useRef(false);
  const close = useCallback(() => {
    if (closing.current) return; // once: Escape and a touch beside may both ask
    closing.current = true;
    setOpen(false);
    router.back();
  }, [router]);
  const value = useMemo(() => ({ close }), [close]);

  return (
    <DishPanelContext.Provider value={value}>
      <AdaptiveDialog open={open} onClose={close} title={title} className={styles['dishPanel']}>
        {children}
      </AdaptiveDialog>
    </DishPanelContext.Provider>
  );
}
