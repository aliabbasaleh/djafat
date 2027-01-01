/**
 * FEAT-052 (SPEC-052-05): how wide the courier's screens are — a phone, a tablet or a computer, the
 * same three frames as the consoles (SPEC-026-01): tabs at the bottom under 905 px, a narrow column
 * at the left up to 1239 px, the whole menu beyond. Pure, so the sizes are tested without a screen.
 */
export type NavKind = 'tabs' | 'rail' | 'menu';

export const TABLET_FROM = 600;
export const RAIL_FROM = 905;
export const MENU_FROM = 1240;
export const RAIL_WIDTH = 96;
export const MENU_WIDTH = 256;
/** A page never grows past this: longer lines are harder to read. */
export const PAGE_MAX = 1200;
/** The gap between two cards, and between two columns. */
export const GAP = 12;

/** Two columns need this much room, whatever the menu beside them takes. */
const SPLIT_FROM = 700;
/** The narrowest a card of a grid may be. */
const CARD_MIN = 260;

/** R1: where the four tabs are at this window width. */
export function navKind(windowWidth: number): NavKind {
  if (windowWidth >= MENU_FROM) return 'menu';
  return windowWidth >= RAIL_FROM ? 'rail' : 'tabs';
}

/** What the tabs take of the window's width: nothing at the bottom. */
export function navWidth(windowWidth: number): number {
  const kind = navKind(windowWidth);
  return kind === 'menu' ? MENU_WIDTH : kind === 'rail' ? RAIL_WIDTH : 0;
}

export interface PageLayout {
  /** The margin on each side. */
  readonly gutter: number;
  /** The room left for the page between its margins. */
  readonly content: number;
  /** R2: two columns side by side; one under the other otherwise. */
  readonly split: boolean;
  /** R2: how many cards of a grid stand on a line. */
  readonly cards: 1 | 2 | 3;
}

/** R2: the page beside the menu (`beside`, 0 without one) in a window of this width. */
export function pageLayout(windowWidth: number, beside = 0): PageLayout {
  const gutter = windowWidth >= RAIL_FROM ? 32 : windowWidth >= TABLET_FROM ? 24 : 16;
  const content = Math.min(PAGE_MAX, Math.max(0, windowWidth - beside - 2 * gutter));
  const fits = Math.floor((content + GAP) / (CARD_MIN + GAP));
  return {
    gutter,
    content,
    split: content >= SPLIT_FROM,
    cards: fits >= 3 ? 3 : fits === 2 ? 2 : 1,
  };
}
