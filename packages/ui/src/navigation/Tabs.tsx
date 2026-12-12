'use client';

import { useRef, type KeyboardEvent } from 'react';
import { VisuallyHidden } from '../foundations/VisuallyHidden.js';
import { cx } from '../utils/cx.js';
import styles from './Navigation.module.css';

export interface TabItem {
  readonly id: string;
  readonly label: string;
  /** FEAT-032 (SPEC-032-01 R2): a number shown with the label — « Nouvelles » 2 — 99 at most, then « 99+ ». */
  readonly count?: number | undefined;
  /** The number is drawn to catch the eye while it is above 0 (the new orders). */
  readonly alert?: boolean | undefined;
}

export interface TabsProps {
  readonly items: readonly TabItem[];
  readonly activeId: string;
  readonly onChange: (id: string) => void;
  readonly 'aria-label': string;
  /** `segmented`: equal tabs on a grey track, the number above the label (the order board under 905 px). */
  readonly variant?: 'underline' | 'segmented';
  /** What a screen reader hears for a number (« 2 commandes ») — the number alone otherwise. */
  readonly countLabel?: ((count: number, item: TabItem) => string) | undefined;
  readonly className?: string;
}

function countText(count: number): string {
  return count > 99 ? '99+' : String(count);
}

/** A `tablist` with the full WAI-ARIA APG keyboard pattern: ←/→ moves AND activates, Home/End jump to the ends. */
export function Tabs({
  items,
  activeId,
  onChange,
  variant = 'underline',
  countLabel,
  className,
  ...rest
}: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function focusAndSelect(index: number) {
    const clamped = (index + items.length) % items.length;
    const id = items[clamped]?.id;
    if (id === undefined) return;
    onChange(id);
    const btn = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[clamped];
    btn?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = items.findIndex((i) => i.id === activeId);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusAndSelect(currentIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusAndSelect(currentIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusAndSelect(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusAndSelect(items.length - 1);
    }
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      className={cx(styles['tabList'], variant === 'segmented' && styles['segmented'], className)}
      onKeyDown={onKeyDown}
      {...rest}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        const hasCount = item.count !== undefined;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={active}
            aria-controls={`tabpanel-${item.id}`}
            tabIndex={active ? 0 : -1}
            className={cx(styles['tab'], active && styles['active'])}
            onClick={() => onChange(item.id)}
          >
            <span className={styles['tabLabel']}>{item.label}</span>
            {hasCount && (
              <span
                className={cx(
                  styles['tabCount'],
                  item.alert && (item.count ?? 0) > 0 && styles['tabCountAlert'],
                )}
                aria-hidden={countLabel ? 'true' : undefined}
                data-alert={item.alert && (item.count ?? 0) > 0 ? 'yes' : undefined}
              >
                {countText(item.count ?? 0)}
              </span>
            )}
            {hasCount && countLabel && (
              <VisuallyHidden>, {countLabel(item.count ?? 0, item)}</VisuallyHidden>
            )}
          </button>
        );
      })}
    </div>
  );
}
