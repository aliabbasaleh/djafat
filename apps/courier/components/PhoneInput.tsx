import { useContext, type Ref } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';
import { tokens } from '@djafat/tokens';
import type { PhoneUse } from '@djafat/core';
import { DIAL_CODE, phoneFieldShowsDialCode } from '@djafat/sdk';
import { CardButtons } from './BigButton';
import { FieldMessage } from './FormBits';

interface PhoneInputProps extends Omit<TextInputProps, 'style' | 'keyboardType' | 'value'> {
  /** The field's name, read with « indicatif +235 » while the prefix shows. */
  readonly label: string;
  readonly value: string;
  /** What the number is for (SPEC-024-02): a Mobile Money number always keeps « +235 ». */
  readonly use?: PhoneUse;
  /** The screen's own input style. */
  readonly inputStyle: StyleProp<TextStyle>;
  /** A refusal said right under the field (SPEC-024-01 R8, SPEC-024-02). */
  readonly error?: string | null | undefined;
  /** To move the focus here after a refusal (review of FEAT-024, note 1). */
  readonly inputRef?: Ref<TextInput> | undefined;
}

/**
 * A phone field with « +235 » in front of the box (FEAT-024, SPEC-024-02 R1):
 * the 8 digits are enough; a number typed with another country code replaces
 * the prefix, except for Mobile Money. A refusal shows under the box.
 */
export function PhoneInput({
  label,
  value,
  use = 'account',
  inputStyle,
  error,
  inputRef,
  ...rest
}: PhoneInputProps) {
  /** FEAT-055: on the sign-in card, the same message (and icon) as the other fields. */
  const onCard = useContext(CardButtons);
  const dial = phoneFieldShowsDialCode(value, use);
  return (
    <View>
      <View style={styles.row}>
        {dial ? (
          <Text style={styles.leading} importantForAccessibility="no" accessibilityElementsHidden>
            {DIAL_CODE}
          </Text>
        ) : null}
        <TextInput
          ref={inputRef}
          style={[
            inputStyle,
            styles.box,
            dial ? styles.affixed : null,
            error ? styles.invalid : null,
          ]}
          value={value}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          placeholderTextColor={tokens.color.text.muted}
          accessibilityLabel={dial ? `${label}, indicatif ${DIAL_CODE}` : label}
          aria-invalid={error ? true : undefined}
          {...rest}
        />
      </View>
      {onCard ? <FieldMessage message={error} /> : null}
      {error && !onCard ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          aria-live="polite"
          style={styles.error}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  leading: {
    minHeight: 48,
    paddingHorizontal: tokens.space['3'],
    lineHeight: 46,
    textAlignVertical: 'center',
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: tokens.color.border.strong,
    borderTopLeftRadius: tokens.radius.md,
    borderBottomLeftRadius: tokens.radius.md,
    backgroundColor: tokens.color.bg.surfaceAlt,
    color: tokens.color.text.secondary,
    fontSize: tokens.type.size.body,
    fontWeight: '600',
  },
  // FEAT-046 (SPEC-046-07 R1): a text box is never narrower than about 20 characters of its font
  // unless allowed to be; on Linux's wider fonts the sign-up's field ran past a 320 px window.
  box: { flex: 1, minWidth: 0 },
  affixed: { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 },
  invalid: { borderColor: tokens.color.state.danger },
  error: {
    marginTop: tokens.space['1'],
    color: tokens.color.state.danger,
    fontSize: tokens.type.size.label,
  },
});
