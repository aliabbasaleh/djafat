'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PageLink as Link } from './PageLink.js';
import { usePathname } from 'next/navigation';
import { BrandLogo, type BrandImageSource } from '../brand/BrandLogo.js';
import { Icon } from '../icons/Icon.js';
import { Drawer } from '../overlay/Drawer.js';
import { VisuallyHidden } from '../foundations/VisuallyHidden.js';
import { cx } from '../utils/cx.js';
import { WIDE_QUERY, useMediaQuery } from '../utils/useMediaQuery.js';
import { ShellBellButton, ShellNotices, type AppShellBell } from './ShellBell.js';
import {
  activeHref,
  badgeText,
  initials,
  splitTabs,
  type ShellNavGroup,
  type ShellNavItem,
} from './shell-nav.js';
import styles from './AppShell.module.css';

export type { ShellNavGroup, ShellNavItem } from './shell-nav.js';
export type { AppShellBell, ShellNotice } from './ShellBell.js';

export interface AppShellStatus {
  readonly label: string;
  readonly tone: 'success' | 'neutral';
  /** Where the state is changed (the restaurant's profile). */
  readonly href?: string;
  /**
   * FEAT-032 (SPEC-032-04 R1): the state is a switch — lit when `on`, `onToggle` on a press. `disabled`
   * shows it as unavailable (`aria-disabled`) and still calls `onToggle`, so the console can say why.
   */
  readonly toggle?:
    | { readonly on: boolean; readonly onToggle: () => void; readonly disabled?: boolean }
    | undefined;
}

export interface AppShellProps {
  /** `djafat/logo.png`, imported by the application — shown as it is, on white. */
  readonly logoSrc: BrandImageSource;
  /** `djafat/icon.png`, for the narrow column. */
  readonly iconSrc: BrandImageSource;
  /** « Restaurant », « Admin ». */
  readonly appName: string;
  readonly homeHref: string;
  readonly groups: readonly ShellNavGroup[];
  /** Addresses shown as tabs under 905 px, the others behind « Plus »; none: a « Menu » button. */
  readonly tabs?: readonly string[] | undefined;
  /** 905 to 1239 px: a narrow column with short names, or the full side menu. */
  readonly mid?: 'rail' | 'sidebar';
  /** Where we are (the restaurant's name and state), instead of the console's name. */
  readonly context?:
    | { readonly title: string; readonly status?: AppShellStatus | undefined }
    | undefined;
  /** The signed-in person; `role` (« Compte restaurant », « Administrateur ») shows under the name in a panel. */
  readonly account: {
    readonly name: string | null;
    readonly role?: string | undefined;
    readonly onSignOut: () => void;
  };
  /**
   * FEAT-047 (SPEC-047-05 R1): a « Rechercher » button — an icon at the end of the top bar under
   * 905 px, a row under the logo of the side column from 905 px with its shortcut written out. The
   * console opens its own search; none: no button (the restaurant console).
   */
  readonly search?: AppShellSearch | undefined;
  /**
   * FEAT-051 (SPEC-051-04 R5): the bell — at the end of the top bar under 905 px (before the
   * magnifier, when there is one), in the side column from 905 px, with the number of lines not read —
   * and its panel; none: no bell.
   */
  readonly bell?: AppShellBell | undefined;
  /**
   * FEAT-047 (SPEC-047-06 R3, R6): shown first in the content, above the page (the offline
   * banner); it stays in view under the top bar, or at the top of the content column.
   */
  readonly banner?: ReactNode;
  readonly children: ReactNode;
}

/** FEAT-047 (SPEC-047-05 R1): what opens the console's search, and its shortcut. */
export interface AppShellSearch {
  readonly onOpen: () => void;
  /** Written out (« Ctrl K », « ⌘ K ») and for assistive technologies (`Control+K`, `Meta+K`). */
  readonly shortcut?: { readonly label: string; readonly keys: string } | undefined;
}

/**
 * The frame of a console's signed-in pages (FEAT-026, SPEC-026-01): a top bar and tabs or a
 * « Menu » button under 905 px, a narrow column or the side menu from 905 px, the full side menu
 * from 1240 px. It reads no data: the console passes its entries, counts, state and person (R10).
 */
export function AppShell({
  logoSrc,
  iconSrc,
  appName,
  homeHref,
  groups,
  tabs,
  mid = 'sidebar',
  context,
  account,
  search,
  bell,
  banner,
  children,
}: AppShellProps) {
  const pathname = usePathname() ?? '';
  const wide = useMediaQuery(WIDE_QUERY);
  const [panel, setPanel] = useState<'more' | 'menu' | 'bell' | null>(null);
  const items = groups.flatMap((group) => group.items);
  const current = activeHref(pathname, items);
  const hasTabs = tabs !== undefined && tabs.length > 0;
  const { tabs: tabItems, more } = splitTabs(items, hasTabs ? tabs : []);
  const lastPath = useRef(pathname);

  // A new page closes an open panel (R6).
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      setPanel(null);
    }
  }, [pathname]);

  const homeLabel = `DJAFAT ${appName} — accueil`;
  const title = context?.title ?? appName;
  const name = account.name?.trim() ? account.name.trim() : null;
  const close = () => setPanel(null);
  const closeBell = () => {
    close();
    bell?.onRead();
  };
  const bellButton = (place: 'top' | 'side') =>
    bell && (
      <ShellBellButton
        bell={bell}
        place={place}
        open={panel === 'bell'}
        onOpen={() => setPanel('bell')}
      />
    );

  /**
   * One entry. `side`: the side column, where the narrow form shows the short name (the full name
   * stays its accessible name); `panel`: a panel's list; `tab`: the bottom bar.
   */
  const entry = (item: ShellNavItem, variant: 'side' | 'panel' | 'tab', onChoose?: () => void) => {
    const active = current === item.href;
    const count = item.badge ? badgeText(item.badge.count) : null;
    const short =
      variant === 'side' && item.shortLabel && item.shortLabel !== item.label
        ? item.shortLabel
        : null;
    return (
      <Link
        key={item.href}
        href={item.href}
        className={cx(
          variant === 'tab' ? styles['tab'] : styles['item'],
          active && styles['active'],
        )}
        aria-current={active ? 'page' : undefined}
        data-short={short ? 'yes' : undefined}
        {...(onChoose ? { onClick: onChoose } : {})}
      >
        <span className={styles['itemIcon']}>
          <Icon name={item.icon} size={variant === 'tab' ? 24 : 20} />
        </span>
        <span className={styles['label']}>{item.label}</span>
        {short && (
          <span className={styles['shortLabel']} aria-hidden="true">
            {short}
          </span>
        )}
        {count && item.badge && (
          <>
            <span className={styles['badge']} aria-hidden="true">
              {count}
            </span>
            <VisuallyHidden>, {item.badge.label(item.badge.count as number)}</VisuallyHidden>
          </>
        )}
      </Link>
    );
  };

  const status = context?.status ? (
    context.status.toggle ? (
      <button
        type="button"
        role="switch"
        aria-checked={context.status.toggle.on}
        aria-disabled={context.status.toggle.disabled ? true : undefined}
        className={cx(
          styles['status'],
          styles[context.status.tone],
          styles['statusSwitch'],
          context.status.toggle.on && styles['statusOn'],
          context.status.toggle.disabled && styles['statusDisabled'],
        )}
        onClick={context.status.toggle.onToggle}
      >
        {context.status.label}
        <span className={styles['knob']} aria-hidden="true" />
      </button>
    ) : context.status.href ? (
      <Link
        href={context.status.href}
        className={cx(styles['status'], styles[context.status.tone])}
      >
        {context.status.label}
      </Link>
    ) : (
      <span className={cx(styles['status'], styles[context.status.tone])}>
        {context.status.label}
      </span>
    )
  ) : null;

  const who = (
    <span className={styles['avatar']} aria-hidden="true">
      {initials(name) ?? <Icon name="user" size={20} />}
    </span>
  );

  /**
   * The side column's foot: the signed-in person and « Déconnexion » under the name. In the narrow
   * form the same button becomes « Quitter », its accessible name staying « Déconnexion ».
   */
  const sideAccount = (
    <div className={styles['account']}>
      {who}
      <span className={styles['accountText']}>
        <span className={styles['accountName']}>{name ?? 'Mon compte'}</span>
        <button type="button" className={styles['signOut']} onClick={account.onSignOut}>
          <Icon name="log-out" size={16} />
          <span className={styles['quit']} aria-hidden="true">
            Quitter
          </span>
          <span className={styles['signOutText']}>Déconnexion</span>
        </button>
      </span>
    </div>
  );

  /** A panel's foot (FEAT-026-VIS03): the person and their role, then « Déconnexion » as a row. */
  const panelAccount = (
    <>
      <div className={styles['account']}>
        {who}
        <span className={styles['accountText']}>
          <span className={styles['accountName']}>{name ?? 'Mon compte'}</span>
          {account.role && <span className={styles['accountRole']}>{account.role}</span>}
        </span>
      </div>
      <button type="button" className={styles['panelSignOut']} onClick={account.onSignOut}>
        <Icon name="log-out" size={20} />
        Déconnexion
      </button>
    </>
  );

  const panelList = (list: readonly ShellNavGroup[]) =>
    list.map((group, index) =>
      group.items.length === 0 ? null : (
        <div key={group.title ?? `group-${index}`}>
          {group.title && <p className={styles['groupTitle']}>{group.title}</p>}
          {group.items.map((item) => entry(item, 'panel', close))}
        </div>
      ),
    );

  return (
    <div className={styles['shell']} data-mid={mid} data-tabs={hasTabs ? 'yes' : 'no'}>
      <a href="#contenu" className={styles['skip']}>
        Aller au contenu
      </a>

      <header className={styles['topBar']}>
        {!hasTabs && (
          <button
            type="button"
            className={styles['menuButton']}
            aria-label="Menu"
            aria-haspopup="dialog"
            aria-expanded={panel === 'menu'}
            onClick={() => setPanel('menu')}
          >
            <Icon name="menu" size={24} />
          </button>
        )}
        <Link href={homeHref} className={styles['topBrand']} aria-label={homeLabel}>
          <BrandLogo src={logoSrc} height={28} priority className={styles['topLogo']} />
        </Link>
        <span className={styles['separator']} aria-hidden="true" />
        <span className={styles['topTitle']}>{title}</span>
        {status}
        {/* Before the magnifier, which keeps the right edge (SPEC-047-05 R1). */}
        {bellButton('top')}
        {search && (
          <button
            type="button"
            className={styles['searchButton']}
            aria-label="Rechercher"
            aria-haspopup="dialog"
            aria-keyshortcuts={search.shortcut?.keys}
            onClick={search.onOpen}
          >
            <Icon name="search" size={24} />
          </button>
        )}
      </header>

      <aside className={styles['side']} data-mid={mid}>
        <Link href={homeHref} className={styles['sideBrand']} aria-label={homeLabel}>
          <BrandLogo src={logoSrc} height={32} className={styles['sideLogo']} />
          <BrandLogo src={iconSrc} height={40} alt="" className={styles['sideIcon']} />
          <span className={styles['separator']} aria-hidden="true" />
          <span className={styles['sideAppName']}>{appName}</span>
        </Link>
        {search && (
          <button
            type="button"
            className={styles['sideSearch']}
            aria-label="Rechercher"
            aria-haspopup="dialog"
            aria-keyshortcuts={search.shortcut?.keys}
            onClick={search.onOpen}
          >
            <Icon name="search" size={20} />
            <span className={styles['sideSearchLabel']}>Rechercher</span>
            {search.shortcut && (
              <kbd className={styles['kbd']} aria-hidden="true">
                {search.shortcut.label}
              </kbd>
            )}
          </button>
        )}
        {bellButton('side')}
        {context && (
          <div className={styles['place']}>
            <span className={styles['placeName']}>{context.title}</span>
            {status}
          </div>
        )}
        <nav className={styles['sideNav']} aria-label="Navigation principale">
          {groups.map((group, index) =>
            group.items.length === 0 ? null : (
              <div key={group.title ?? `group-${index}`}>
                {group.title && <p className={styles['groupTitle']}>{group.title}</p>}
                {group.items.map((item) => entry(item, 'side'))}
              </div>
            ),
          )}
        </nav>
        <div className={styles['sideFoot']}>{sideAccount}</div>
      </aside>

      <main id="contenu" tabIndex={-1} className={styles['main']}>
        {banner && <div className={styles['banner']}>{banner}</div>}
        {children}
      </main>

      {hasTabs && (
        <nav className={styles['tabBar']} aria-label="Onglets">
          {tabItems.map((item) => entry(item, 'tab'))}
          <button
            type="button"
            className={cx(
              styles['tab'],
              more.some((item) => item.href === current) && styles['active'],
            )}
            aria-haspopup="dialog"
            aria-expanded={panel === 'more'}
            onClick={() => setPanel('more')}
          >
            <span className={styles['itemIcon']}>
              <Icon name="ellipsis" size={24} />
            </span>
            <span className={styles['label']}>Plus</span>
          </button>
        </nav>
      )}

      <Drawer open={panel === 'more'} onClose={close} title="Plus" side="bottom">
        <nav aria-label="Plus de pages">{panelList([{ items: more }])}</nav>
        <div className={styles['panelRule']} />
        {panelAccount}
      </Drawer>
      <Drawer open={panel === 'menu'} onClose={close} title="Menu" side="left">
        <nav aria-label="Toutes les pages">{panelList(groups)}</nav>
        <div className={styles['panelRule']} />
        {panelAccount}
      </Drawer>
      {bell && (
        <Drawer
          open={panel === 'bell'}
          onClose={closeBell}
          title="Notifications"
          side={wide ? 'right' : 'bottom'}
        >
          <ShellNotices
            bell={bell}
            onChoose={(open) => {
              closeBell();
              open();
            }}
          />
        </Drawer>
      )}
    </div>
  );
}
