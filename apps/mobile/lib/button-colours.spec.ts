import { describe, expect, it } from 'vitest';
import { tokens } from '@djafat/tokens';
import { contrastRatio } from '@djafat/tokens/scan';
import { VARIANT_BG, VARIANT_TEXT } from './button-colours';

/** Where a transparent (ghost) button sits: the app's screens are on canvas or white. */
const SCREENS = [tokens.color.bg.canvas, tokens.color.bg.surface];

describe('Button colours (FEAT-025)', () => {
  it('SPEC-025-01-SC11 — chaque variante écrit à 4,5:1 au moins sur son fond', () => {
    const variants = Object.keys(VARIANT_BG) as (keyof typeof VARIANT_BG)[];
    const weak = variants.flatMap((variant) =>
      (VARIANT_BG[variant] === 'transparent' ? SCREENS : [VARIANT_BG[variant]])
        .map((bg) => ({ variant, bg, ratio: contrastRatio(VARIANT_TEXT[variant], bg) }))
        .filter((pair) => pair.ratio < 4.5),
    );
    expect(weak).toEqual([]);
  });

  it("SPEC-025-01-SC11 — bleu marine sur l'orange de la marque, blanc sur le rouge", () => {
    expect(VARIANT_TEXT.primary).toBe(tokens.color.brand.onPrimary);
    expect(VARIANT_TEXT.danger).toBe(tokens.color.text.inverse);
    expect(VARIANT_TEXT.ghost).toBe(tokens.color.text.brand);
  });
});
