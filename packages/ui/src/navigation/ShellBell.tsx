'use client';

import type { ReactNode } from 'react';
import { Icon } from '../icons/Icon.js';
import type { IconName } from '../icons/icon-nodes.js';
import { VisuallyHidden } from '../foundations/VisuallyHidden.js';
import { cx } from '../utils/cx.js';
import { badgeText } from './shell-nav.js';
import styles from './ShellBell.module.css';

/** FEAT-051 (SPEC-051-04 R5): one line of a console's bell — what happened, and when. */
export interface ShellNotice {
  /** Unique, and the same from one reading to the next. */
  readonly id: string;
  readonly icon: IconName;
  readonly tone?: 'danger' | 'warning' | undefined;
  /** « Commande DJF-1042 annulée ». */
  readonly title: string;
  readonly detail?: string | undefined;
  /** « il y a 5 min ». */
  readonly when: string;
  readonly unread: boolean;
  /** Where it is dealt with: the line is then a button, and the panel closes first. */
  readonly onOpen?: (() => void) | undefined;
}

export interface AppShellBell {
  /** The latest first. */
  readonly notices: readonly ShellNotice[];
  /** Under the list: what the bell keeps, and how long. */
  readonly note?: string | undefined;
  /** The panel was closed: what it showed has been read. */
  readonly onRead: () => void;
}

const unreadCount = (bell: AppShellBell) => bell.notices.filter((notice) => notice.unread).length;

/** The button's name: « Notifications », « Notifications, 2 non lues ». */
export function bellName(unread: number): string {
  if (unread < 1) return 'Notifications';
  return `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}`;
}

/** The button, in the top bar (`top`) or in the side column (`side`): a bell and what is not read. */
export function ShellBellButton({
  bell,
  place,
  open,
  onOpen,
}: {
  readonly bell: AppShellBell;
  readonly place: 'top' | 'side';
  readonly open: boolean;
  readonly onOpen: () => void;
}) {
  const unread = unreadCount(bell);
  const badge = badgeText(unread);
  return (
    <button
      type="button"
      className={place === 'top' ? styles['top'] : styles['side']}
      aria-label={bellName(unread)}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
    >
      <Icon name="bell" size={place === 'top' ? 24 : 20} />
      {place === 'side' && <span className={styles['label']}>Notifications</span>}
      {badge && (
        <span className={styles['badge']} aria-hidden="true">
          {badge}
        </span>
      )}
    </button>
  );
}

/** The panel's list: the latest first, what is not read marked by a dot and said to a screen reader. */
export function ShellNotices({
  bell,
  onChoose,
}: {
  readonly bell: AppShellBell;
  readonly onChoose: (open: () => void) => void;
}) {
  const line = (notice: ShellNotice): ReactNode => (
    <>
      <span className={cx(styles['icon'], notice.tone && styles[notice.tone])}>
        <Icon name={notice.icon} size={20} />
      </span>
      <span className={styles['text']}>
        <strong>
          {notice.title}
          {notice.unread && <VisuallyHidden>, non lue</VisuallyHidden>}
        </strong>
        {notice.detail && <span>{notice.detail}</span>}
        <small>{notice.when}</small>
      </span>
      {notice.unread && <span className={styles['dot']} aria-hidden="true" />}
    </>
  );
  return (
    <>
      {bell.notices.length === 0 ? (
        <p className={styles['empty']}>Aucune notification pour le moment.</p>
      ) : (
        <ul className={styles['list']}>
          {bell.notices.map((notice) => {
            const { onOpen } = notice;
            return (
              <li key={notice.id}>
                {onOpen ? (
                  <button
                    type="button"
                    className={cx(styles['line'], styles['press'])}
                    onClick={() => onChoose(onOpen)}
                  >
                    {line(notice)}
                  </button>
                ) : (
                  <div className={styles['line']}>{line(notice)}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {bell.note && <p className={styles['note']}>{bell.note}</p>}
    </>
  );
}
