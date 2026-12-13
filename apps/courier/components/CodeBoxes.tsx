import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { codeFromInput } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';

/**
 * FEAT-029 (SPEC-029-03 R1, R2): the code in six boxes drawn over ONE field,
 * so the phone's code suggestion and pasting work (`oneTimeCode`, number
 * pad). The boxes are decoration; the field is what a screen reader reads.
 * `onComplete` fires when the last digit arrives, once per code typed.
 *
 * FEAT-033 (SPEC-033-04 R4): `length` 4 for the delivery code the customer
 * reads out — never a one-time code of the phone there.
 */
export function CodeBoxes({
  value,
  onChange,
  onComplete,
  autoFocus = true,
  length = 6,
  label = `Code à ${length} chiffres`,
}: {
  readonly value: string;
  readonly onChange: (code: string) => void;
  readonly onComplete?: (code: string) => void;
  readonly autoFocus?: boolean;
  readonly length?: number;
  readonly label?: string;
}) {
  const field = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const previous = useRef(value);
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    if (value.length === length && previous.current.length < length) complete.current?.(value);
    previous.current = value;
  }, [value, length]);

  const current = Math.min(value.length, length - 1);
  const oneTime = length === 6;
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable accessible={false} onPress={() => field.current?.focus()} style={styles.row}>
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={[
              styles.box,
              value[i] !== undefined && styles.filled,
              focused && i === current && styles.current,
            ]}
          >
            <Text style={styles.digit}>{value[i] ?? ''}</Text>
          </View>
        ))}
        <TextInput
          ref={field}
          value={value}
          onChangeText={(typed) => onChange(codeFromInput(typed).slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          textContentType={oneTime ? 'oneTimeCode' : 'none'}
          autoComplete={oneTime ? 'one-time-code' : 'off'}
          autoCorrect={false}
          caretHidden
          accessibilityLabel={label}
          autoFocus={autoFocus}
          style={styles.field}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: tokens.space['2'] },
  label: { fontSize: tokens.type.size.label, fontWeight: '600', color: tokens.color.text.primary },
  row: { flexDirection: 'row', gap: tokens.space['2'], position: 'relative' },
  box: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.bg.surface,
  },
  filled: { borderColor: tokens.color.text.primary },
  current: { borderWidth: 2, borderColor: tokens.color.text.primary },
  digit: { fontSize: 24, fontWeight: '800', color: tokens.color.text.primary },
  // Over the boxes, invisible: taps, the code suggestion and pasting reach it.
  field: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.02,
    color: 'transparent',
    fontSize: 16,
  },
});
