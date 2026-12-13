/**
 * Plan F-74 / audit FE-16: two tiles side by side on a 360 px phone leave about 126 px for the
 * figure; at 24 px bold, « 4 000 FCFA » was cut (« 4 000 FC… ») in the web app, where React
 * Native's `adjustsFontSizeToFit` does nothing. Under 380 px the figure is smaller, and it may take a
 * second line rather than be cut.
 */
export const NARROW_SCREEN_PX = 380;

/** The figure's size for this window width. */
export function statValueSize(windowWidth: number): number {
  return windowWidth < NARROW_SCREEN_PX ? 20 : 24;
}

/** A long figure (« 125 000 FCFA ») wraps on two lines; it is never cut. */
export const STAT_VALUE_LINES = 2;
