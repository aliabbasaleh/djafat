import { StyleSheet } from 'react-native';
import { tokens } from '@djafat/tokens';

/** FEAT-055 (SPEC-055-01 R6): the card's fields, with the kit's sizes (50 px tall). */
export const authFields = StyleSheet.create({
  form: { gap: tokens.space['4'] },
  field: { gap: tokens.space['1'] },
  label: {
    fontSize: tokens.type.size.label,
    lineHeight: 20,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space['3'],
    fontSize: 16,
    color: tokens.color.text.primary,
    backgroundColor: tokens.color.bg.surface,
    // In a browser: the ring of the other portals' fields, not the browser's blue.
    outlineColor: tokens.color.focusRing,
  },
  invalid: { borderColor: tokens.color.state.danger },
});
