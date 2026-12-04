import { describe, expect, it } from 'vitest';
import {
  CONTRAST_PAIRS,
  checkContrastPairs,
  contrastRatio,
  formatContrast,
  resolveColour,
} from './contrast.js';
import { tokens } from './index.js';

const ratio = (fg: string, bg: string): number =>
  contrastRatio(resolveColour(fg), resolveColour(bg));

describe('contrastRatio (WCAG 2.x)', () => {
  it('gives 21:1 for black on white and 1:1 for a colour on itself, in either order', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FD6901', '#FD6901')).toBeCloseTo(1, 5);
  });

  it('formats a ratio the French way, with two decimals', () => {
    expect(formatContrast(4.5)).toBe('4,50:1');
    expect(formatContrast(16.9666)).toBe('16,97:1');
  });

  it('refuses a colour it cannot read', () => {
    expect(() => contrastRatio('rgba(0,0,0,0.5)', '#FFFFFF')).toThrow();
    expect(() => resolveColour('color.nowhere')).toThrow();
  });
});

describe('SPEC-025-01 — contrast pairs (R9, R10)', () => {
  it('SPEC-025-01-SC07 — chaque paire de R10 atteint son seuil', () => {
    const failing = checkContrastPairs()
      .filter((r) => !r.ok)
      .map((r) => `${r.pair.fg} sur ${r.pair.bg} : ${formatContrast(r.ratio)} < ${r.pair.min}`);
    expect(failing).toEqual([]);
  });

  it('SPEC-025-01-SC07 — R10 : les textes à 4,5:1, les bordures de contrôle et le focus à 3:1', () => {
    const has = (fg: string, bg: string, min: number) =>
      CONTRAST_PAIRS.some((p) => p.fg === fg && p.bg === bg && p.min === min);
    for (const bg of [
      'color.bg.canvas',
      'color.bg.surface',
      'color.bg.surfaceAlt',
      'color.bg.surfaceHover',
    ]) {
      expect(has('color.text.primary', bg, 4.5)).toBe(true);
      expect(has('color.text.secondary', bg, 4.5)).toBe(true);
      expect(has('color.text.muted', bg, 4.5)).toBe(true);
    }
    expect(has('color.text.primary', 'color.brand.soft', 4.5)).toBe(true);
    expect(has('color.text.brand', 'color.bg.surface', 4.5)).toBe(true);
    expect(has('color.text.brand', 'color.bg.canvas', 4.5)).toBe(true);
    for (const bg of [
      'color.brand.primary',
      'color.brand.primaryHover',
      'color.brand.primaryStrong',
    ]) {
      expect(has('color.brand.onPrimary', bg, 4.5)).toBe(true);
    }
    for (const state of ['success', 'warning', 'danger', 'info']) {
      for (const bg of ['color.bg.surface', 'color.bg.canvas', `color.state.${state}Bg`]) {
        expect(has(`color.state.${state}`, bg, 4.5)).toBe(true);
      }
    }
    expect(has('#FFFFFF', 'color.state.danger', 4.5)).toBe(true);
    for (const bg of ['color.state.danger', 'color.state.success', 'color.text.brand']) {
      expect(has('color.text.inverse', bg, 4.5)).toBe(true);
    }
    for (const bg of ['color.bg.surface', 'color.bg.canvas', 'color.bg.surfaceAlt']) {
      expect(has('color.border.strong', bg, 3)).toBe(true);
      expect(has('color.focusRing', bg, 3)).toBe(true);
    }
  });

  it('SPEC-025-01-SC07 — la même fonction signale une paire trop faible (blanc sur #FD6901)', () => {
    const [result] = checkContrastPairs([{ fg: '#FFFFFF', bg: '#FD6901', min: 4.5 }]);
    expect(result?.ok).toBe(false);
    expect(formatContrast(result?.ratio ?? 0)).toBe('2,92:1');
  });

  it("SPEC-025-01-SC08 — les trois paires faibles d'aujourd'hui sont corrigées", () => {
    expect(ratio('color.brand.onPrimary', 'color.brand.primary')).toBeGreaterThanOrEqual(4.5);
    expect(formatContrast(ratio('color.brand.onPrimary', 'color.brand.primary'))).toBe('5,81:1');
    expect(ratio('color.text.muted', 'color.bg.surface')).toBeGreaterThanOrEqual(4.5);
    expect(formatContrast(ratio('color.text.muted', 'color.bg.surface'))).toBe('5,25:1');
    expect(ratio('color.border.strong', 'color.bg.surface')).toBeGreaterThanOrEqual(3);
    expect(formatContrast(ratio('color.border.strong', 'color.bg.surface'))).toBe('3,55:1');
    expect(ratio('color.border.strong', 'color.bg.canvas')).toBeGreaterThanOrEqual(3);
    expect(formatContrast(ratio('color.border.strong', 'color.bg.canvas'))).toBe('3,31:1');
  });

  it('SPEC-025-05-SC03 — la galerie affiche le contraste que calcule la fonction du test', () => {
    expect(
      formatContrast(contrastRatio(tokens.color.brand.onPrimary, tokens.color.brand.primary)),
    ).toBe('5,81:1');
  });
});
