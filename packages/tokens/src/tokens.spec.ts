import { describe, expect, it } from 'vitest';
import { toCssRootBlock, toCssVariables, tokens } from './index.js';

/** Every token path (leaf) of `main` at 639e4ce, before FEAT-025 — none may disappear (SPEC-025-01 R11). */
const KEYS_BEFORE_FEAT_025 = [
  'color.brand.primary',
  'color.brand.primaryHover',
  'color.brand.primaryStrong',
  'color.brand.onPrimary',
  'color.accent.secondary',
  'color.accent.secondaryHover',
  'color.accent.secondaryStrong',
  'color.bg.canvas',
  'color.bg.surface',
  'color.bg.surfaceAlt',
  'color.bg.surfaceHover',
  'color.text.primary',
  'color.text.secondary',
  'color.text.muted',
  'color.text.disabled',
  'color.border.default',
  'color.border.strong',
  'color.focusRing',
  'color.state.success',
  'color.state.successBg',
  'color.state.warning',
  'color.state.warningBg',
  'color.state.danger',
  'color.state.dangerBg',
  'color.state.info',
  'color.state.infoBg',
  'color.overlay.scrim',
  'space.0',
  'space.1',
  'space.2',
  'space.3',
  'space.4',
  'space.5',
  'space.6',
  'space.8',
  'space.10',
  'space.14',
  'space.xs',
  'space.sm',
  'space.md',
  'space.lg',
  'space.xl',
  'space.2xl',
  'space.3xl',
  'radius.sm',
  'radius.md',
  'radius.lg',
  'radius.xl',
  'radius.pill',
  'shadow.none',
  'shadow.subtle',
  'shadow.card',
  'shadow.elevated',
  'shadow.modal',
  'motion.duration.fast',
  'motion.duration.base',
  'motion.duration.slow',
  'motion.easing.standard',
  'motion.easing.decelerate',
  'motion.easing.accelerate',
  'type.family',
  'type.size.display',
  'type.size.h1',
  'type.size.h2',
  'type.size.h3',
  'type.size.body',
  'type.size.small',
  'type.size.caption',
  'type.size.label',
  'type.size.button',
  'type.weight.regular',
  'type.weight.medium',
  'type.weight.semibold',
  'type.weight.bold',
  'type.weight.extrabold',
  'type.lineHeight.tight',
  'type.lineHeight.snug',
  'type.lineHeight.normal',
  'type.lineHeight.relaxed',
  'breakpoint.xs',
  'breakpoint.sm',
  'breakpoint.md',
  'breakpoint.lg',
  'breakpoint.xl',
  'breakpoint.2xl',
  'z.base',
  'z.sticky',
  'z.header',
  'z.dropdown',
  'z.sheet',
  'z.modal',
  'z.toast',
  'touchTarget.min',
  'touchTarget.primary',
] as const;

function at(path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) =>
        node !== null && typeof node === 'object'
          ? (node as Record<string, unknown>)[key]
          : undefined,
      tokens,
    );
}

describe('tokens', () => {
  it('exposes the brand palette and breakpoints', () => {
    expect(tokens.color.brand.primary).toMatch(/^#[0-9A-F]{6}$/i);
    expect(tokens.breakpoint.md).toBe(600);
    expect(tokens.touchTarget.min).toBe(44);
  });

  it('flattens into kebab-case CSS custom properties', () => {
    const vars = toCssVariables();
    expect(vars['--djafat-color-brand-primary']).toBe(tokens.color.brand.primary);
    expect(vars['--djafat-color-brand-primary-strong']).toBe(tokens.color.brand.primaryStrong);
    expect(vars['--djafat-color-text-brand']).toBe(tokens.color.text.brand);
    expect(vars['--djafat-color-brand-soft']).toBe(tokens.color.brand.soft);
    expect(vars['--djafat-space-4']).toBe('16');
  });

  it('renders a :root block', () => {
    const css = toCssRootBlock();
    expect(css.startsWith(':root {')).toBe(true);
    expect(css).toContain('--djafat-color-brand-primary:');
    expect(css.trimEnd().endsWith('}')).toBe(true);
  });

  // FEAT-025 changes the colour VALUES on purpose (FEAT-025-Q14, Q21): the
  // Bloc 2 values this test used to pin (#E8531B, #C43D0C, #F3EDE4, body 15)
  // were replaced by the logo's colours. Key names stay — next test.
  it('SPEC-025-01-SC01 — les jetons portent les couleurs du logo (R1)', () => {
    expect(tokens.color.brand).toEqual({
      primary: '#FD6901',
      primaryHover: '#F06200',
      primaryStrong: '#E85D00',
      onPrimary: '#051C3C',
      soft: '#FFF1E7',
    });
    expect(tokens.color.accent).toEqual({
      secondary: '#051C3C',
      secondaryHover: '#16345E',
      secondaryStrong: '#03142B',
    });
    expect(tokens.color.bg).toEqual({
      canvas: '#F6F7F9',
      surface: '#FFFFFF',
      surfaceAlt: '#EEF1F5',
      surfaceHover: '#F1F4F8',
    });
    expect(tokens.color.text).toEqual({
      primary: '#051C3C',
      secondary: '#45556C',
      muted: '#5F6D82',
      disabled: '#A0AAB8',
      brand: '#C44A00',
      inverse: '#FFFFFF',
    });
    expect(tokens.color.border).toEqual({ default: '#DDE3EA', strong: '#7C899D' });
    expect(tokens.color.focusRing).toBe('#051C3C');
    expect(tokens.color.state).toEqual({
      success: '#17773A',
      successBg: '#E7F5EC',
      warning: '#8A4F00',
      warningBg: '#FFF3DC',
      danger: '#C02A1D',
      dangerBg: '#FDECEA',
      info: '#1D5EB6',
      infoBg: '#EAF1FC',
    });
    expect(tokens.color.overlay.scrim).toBe('rgba(5,28,60,0.55)');
    expect(tokens.shadow).toEqual({
      none: 'none',
      subtle: '0 1px 2px rgba(5,28,60,0.06)',
      card: '0 2px 8px rgba(5,28,60,0.08)',
      elevated: '0 8px 24px rgba(5,28,60,0.14)',
      modal: '0 24px 48px rgba(5,28,60,0.24)',
    });
  });

  it('SPEC-025-01-SC01 — chaque clé qui existait avant FEAT-025 existe encore', () => {
    const missing = KEYS_BEFORE_FEAT_025.filter((path) => at(path) === undefined);
    expect(missing).toEqual([]);
  });

  it('SPEC-025-03-SC05 — le texte courant fait 16 px et la police nomme Plus Jakarta Sans', () => {
    expect(tokens.type.size.body).toBe(16);
    expect(tokens.type.family.split(',')[0]?.trim()).toBe('Plus Jakarta Sans');
  });

  it('keeps the space and radius scales unchanged', () => {
    expect(tokens.space['4']).toBe(16);
    expect(tokens.radius.md).toBe(12);
  });

  it('exposes the Bloc 3 additions: interaction ramp, shadow, motion, named space/type scales', () => {
    expect(tokens.color.brand.primaryHover).toMatch(/^#[0-9A-F]{6}$/i);
    expect(tokens.color.state.dangerBg).toMatch(/^#[0-9A-F]{6}$/i);
    expect(tokens.shadow.card).toContain('rgba');
    expect(tokens.motion.duration.base).toBe(200);
    expect(tokens.motion.easing.standard).toContain('cubic-bezier');
    // Named aliases resolve to the SAME value as their numeric predecessor.
    expect(tokens.space.md).toBe(tokens.space['4']);
    expect(tokens.space.lg).toBe(tokens.space['6']);
    expect(tokens.type.size.h3).toBe(16);
    expect(tokens.type.weight.bold).toBe(700);
    expect(tokens.type.lineHeight.tight).toBeLessThan(tokens.type.lineHeight.relaxed);
  });
});
