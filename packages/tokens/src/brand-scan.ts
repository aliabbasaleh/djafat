/**
 * Pure text checks behind FEAT-025's brand invariants (SPEC-025-01 SC02, SC06, SC11;
 * SPEC-025-04 SC01, SC02). No file access here: each package's
 * `brand-invariants.spec.ts` reads its own sources and calls these, so turbo's
 * per-package test cache reruns the right check when a file changes.
 */

/** Colours of the Bloc 0 palette that FEAT-025 retired, plus the beige fallback of the empty-cart border. */
export const RETIRED_COLOURS: readonly string[] = [
  '#E8531B',
  '#0E7C66',
  '#D6480F',
  '#C43D0C',
  '#FBF7F2',
  '#1B1712',
  '#C9BFB3',
];

const RETIRED = new RegExp(
  `(${RETIRED_COLOURS.map((c) => c.slice(1)).join('|')})(?![0-9a-f])`,
  'gi',
);

/** Retired colours written in `source`, upper-cased, in order of appearance. */
export function findRetiredColours(source: string): string[] {
  return [...source.matchAll(new RegExp(`#${RETIRED.source}`, 'gi'))].map((m) =>
    m[0].toUpperCase(),
  );
}

/**
 * `brand.primary` used as a TEXT colour: `color: var(--djafat-color-brand-primary)`
 * in CSS, `color: tokens.color.brand.primary` in React Native styles. A border,
 * background or accent in that colour is fine (the property name then has a
 * prefix: `border-color`, `accent-color`, `borderColor`, `backgroundColor`).
 */
export function findBrandPrimaryAsText(source: string): string[] {
  const css = /(?:^|[\s;{])color\s*:\s*var\(\s*--djafat-color-brand-primary\s*\)/g;
  const native = /(?:^|[\s,{(])color\s*:\s*tokens\.color\.brand\.primary\b/g;
  return [...source.matchAll(css), ...source.matchAll(native)].map((m) => m[0].trim());
}

/**
 * CSS rules that paint `brand.primary` as their background but write their text in another
 * colour than `brand.onPrimary` (SPEC-025-01 R14: white on the logo's orange is 2,92:1). A rule
 * that sets no `color` (a hover state, a decorative bar) is fine. Returns the selectors.
 */
export function findTextOnBrandPrimary(css: string): string[] {
  const found: string[] = [];
  for (const [, selectors = '', body = ''] of css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (
      !/(?:^|[\s;])background(?:-color)?\s*:[^;]*--djafat-color-brand-primary(?![\w-])/.test(body)
    ) {
      continue;
    }
    const colour = /(?:^|[\s;])color\s*:\s*([^;]+)/.exec(body)?.[1]?.trim();
    if (colour !== undefined && !/^var\(\s*--djafat-color-brand-on-primary\s*\)$/.test(colour)) {
      found.push(selectors.trim());
    }
  }
  return found;
}

/** Text symbols that Unicode also counts as pictographs, but nobody reads as emoji. */
const NOT_EMOJI = new Set(['©', '®', '™']);

/** Emoji (pictographs) in `source`, variation selectors dropped. */
export function findEmoji(source: string): string[] {
  return [...source.matchAll(/\p{Extended_Pictographic}/gu)]
    .map((m) => m[0])
    .filter((ch) => !NOT_EMOJI.has(ch));
}
