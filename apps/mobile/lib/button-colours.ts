import { tokens } from '@djafat/tokens';

/**
 * Colours of the customer app's `Button` variants (FEAT-025, SPEC-025-01 R3, R12, R14): navy on the
 * logo's orange, white on red, orange text (`text.brand`) for the ghost button. Kept out of the
 * component so a test can measure every pair without React Native.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export const VARIANT_BG: Readonly<Record<ButtonVariant, string>> = {
  primary: tokens.color.brand.primary,
  danger: tokens.color.state.danger,
  secondary: tokens.color.bg.surfaceAlt,
  ghost: 'transparent',
};

export const VARIANT_TEXT: Readonly<Record<ButtonVariant, string>> = {
  primary: tokens.color.brand.onPrimary,
  danger: tokens.color.text.inverse,
  secondary: tokens.color.text.primary,
  ghost: tokens.color.text.brand,
};
