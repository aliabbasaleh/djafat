import localFont from 'next/font/local';

/**
 * Plus Jakarta Sans (SIL OFL 1.1), stored once in `packages/ui/assets/fonts`
 * and served by the console itself: no request to another site, no network at
 * build time (FEAT-025, SPEC-025-03). `display: optional` with a metric-matched
 * fallback, so the text never jumps when the font arrives.
 */
export const brandFont = localFont({
  // FEAT-038 (F-75): the Latin subset, 37 KiB instead of 59 KiB, same weights and look
  // (`packages/ui/assets/fonts/plus-jakarta-sans/SUBSET.md`).
  src: '../../../../packages/ui/assets/fonts/plus-jakarta-sans/PlusJakartaSans-Variable-latin.woff2',
  weight: '200 800',
  style: 'normal',
  // `optional`, never `swap`: the text keeps the metric-matched fallback for the first page of a
  // slow visit instead of re-wrapping when the font arrives (SPEC-025-03 R2, R7; FEAT-025-Q28).
  display: 'optional',
  variable: '--djafat-font-sans',
  fallback: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
  adjustFontFallback: 'Arial',
});
