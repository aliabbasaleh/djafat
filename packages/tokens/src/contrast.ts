import raw from './tokens.json';

/**
 * WCAG 2.x contrast between two colours (FEAT-025, SPEC-025-01 R9-R10).
 *
 * The pairs below are the ones the interface actually draws: a text colour on
 * the backgrounds it is used on (4.5:1), a control border or the focus ring
 * on the backgrounds around it (3:1). `contrast.spec.ts` fails as soon as a
 * token change drops one of them under its threshold, and the dev-only
 * gallery (`apps/web/src/app/galerie`) shows the same numbers.
 */

/** A token path such as `color.text.primary`, or a literal `#RRGGBB`. */
export type ColourRef = string;

export interface ContrastPair {
  readonly fg: ColourRef;
  readonly bg: ColourRef;
  /** 4.5 for text (WCAG 1.4.3), 3 for control borders and focus (1.4.11, 2.4.7). */
  readonly min: 4.5 | 3;
}

export interface ContrastResult {
  readonly pair: ContrastPair;
  readonly ratio: number;
  readonly ok: boolean;
}

const HEX = /^#([0-9a-f]{6})$/i;

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const match = HEX.exec(hex);
  if (!match?.[1]) throw new Error(`Not a #RRGGBB colour: ${hex}`);
  const n = Number.parseInt(match[1], 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** WCAG contrast ratio, from 1 (same colour) to 21 (black on white), whatever the order. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** « 5,81:1 » — two decimals, French decimal comma. */
export function formatContrast(ratio: number): string {
  return `${(Math.round(ratio * 100) / 100).toFixed(2).replace('.', ',')}:1`;
}

/** `color.text.primary` → `#051C3C`; a literal `#RRGGBB` is returned as is. */
export function resolveColour(ref: ColourRef): string {
  if (ref.startsWith('#')) return ref;
  const value = ref
    .split('.')
    .reduce<unknown>(
      (node, key) =>
        node !== null && typeof node === 'object'
          ? (node as Record<string, unknown>)[key]
          : undefined,
      raw,
    );
  if (typeof value !== 'string' || !HEX.test(value)) {
    throw new Error(`No #RRGGBB colour token at ${ref}`);
  }
  return value;
}

const LIGHT_BACKGROUNDS = [
  'color.bg.canvas',
  'color.bg.surface',
  'color.bg.surfaceAlt',
  'color.bg.surfaceHover',
] as const;

const STATES = ['success', 'warning', 'danger', 'info'] as const;

/** SPEC-025-01 R10, the pairs the interface draws. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  ...LIGHT_BACKGROUNDS.flatMap((bg) =>
    (['color.text.primary', 'color.text.secondary', 'color.text.muted'] as const).map(
      (fg): ContrastPair => ({ fg, bg, min: 4.5 }),
    ),
  ),
  { fg: 'color.text.primary', bg: 'color.brand.soft', min: 4.5 },
  // Orange text only on white or the page background: on surfaceAlt it is 4.28:1.
  { fg: 'color.text.brand', bg: 'color.bg.surface', min: 4.5 },
  { fg: 'color.text.brand', bg: 'color.bg.canvas', min: 4.5 },
  ...(
    ['color.brand.primary', 'color.brand.primaryHover', 'color.brand.primaryStrong'] as const
  ).map((bg): ContrastPair => ({ fg: 'color.brand.onPrimary', bg, min: 4.5 })),
  ...STATES.flatMap((state) =>
    (['color.bg.surface', 'color.bg.canvas', `color.state.${state}Bg`] as const).map(
      (bg): ContrastPair => ({ fg: `color.state.${state}`, bg, min: 4.5 }),
    ),
  ),
  { fg: '#FFFFFF', bg: 'color.state.danger', min: 4.5 },
  // White text on the dark fills (R3, R13, R14): danger button, delivered or cancelled order,
  // the accent of a chosen selection control.
  ...(['color.state.danger', 'color.state.success', 'color.text.brand'] as const).map(
    (bg): ContrastPair => ({ fg: 'color.text.inverse', bg, min: 4.5 }),
  ),
  ...(['color.bg.surface', 'color.bg.canvas', 'color.bg.surfaceAlt'] as const).flatMap((bg) => [
    { fg: 'color.border.strong', bg, min: 3 } as const,
    { fg: 'color.focusRing', bg, min: 3 } as const,
  ]),
];

/** Measures each pair (default: all of R10) against its threshold. */
export function checkContrastPairs(
  pairs: readonly ContrastPair[] = CONTRAST_PAIRS,
): ContrastResult[] {
  return pairs.map((pair) => {
    const ratio = contrastRatio(resolveColour(pair.fg), resolveColour(pair.bg));
    return { pair, ratio, ok: ratio >= pair.min };
  });
}
