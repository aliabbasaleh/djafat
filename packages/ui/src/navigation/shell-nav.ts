import type { IconName } from '../icons/icon-nodes.js';

/** One page of a console's menu (FEAT-026, SPEC-026-01). */
export interface ShellNavItem {
  readonly label: string;
  /** In the narrow column at middle widths (« Accueil » for « Tableau de bord »); `label` otherwise. */
  readonly shortLabel?: string;
  readonly href: string;
  readonly icon: IconName;
  /** Lit only on this exact address: a console's home, whose address starts every other one. */
  readonly exact?: boolean;
  /** What waits for this page: the number, and the sentence a screen reader says (« 3 demandes à vérifier »). */
  readonly badge?: {
    readonly count: number | null | undefined;
    readonly label: (count: number) => string;
  };
}

/** A titled run of entries (« Opérations ») ; no title for the first one. */
export interface ShellNavGroup {
  readonly title?: string;
  readonly items: readonly ShellNavItem[];
}

/**
 * The entry of the open page: the one whose address is the page or starts it (a detail page lights
 * its list, R4), the most precise one winning; an `exact` entry only on its own address.
 */
export function activeHref(
  pathname: string,
  items: ReadonlyArray<Pick<ShellNavItem, 'href' | 'exact'>>,
): string | null {
  let best: string | null = null;
  for (const item of items) {
    const match =
      pathname === item.href ||
      (!item.exact && pathname.startsWith(item.href.endsWith('/') ? item.href : `${item.href}/`));
    if (match && (best === null || item.href.length > best.length)) best = item.href;
  }
  return best;
}

/** The counter's text: nothing under 1 or for a non-integer, « 99+ » above 99 (R5). */
export function badgeText(count: number | null | undefined): string | null {
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) return null;
  return count > 99 ? '99+' : String(count);
}

/** The tabs in the order given, and the other entries, in theirs, behind « Plus » (R1). */
export function splitTabs<T extends { readonly href: string }>(
  items: readonly T[],
  tabHrefs: readonly string[],
): { tabs: T[]; more: T[] } {
  const tabs = tabHrefs
    .map((href) => items.find((item) => item.href === href))
    .filter((item): item is T => item !== undefined);
  return { tabs, more: items.filter((item) => !tabHrefs.includes(item.href)) };
}

/** Up to two initials of the signed-in person, for the round badge of the account; null without a name. */
export function initials(name: string | null | undefined): string | null {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  return words
    .slice(0, 2)
    .map((word) => word[0]!.toLocaleUpperCase('fr'))
    .join('');
}
