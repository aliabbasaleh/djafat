import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { tokens } from '@djafat/tokens';
import { FieldMessage } from './FormBits';
import { Icon } from './Icon';
import { authFields } from './auth-fields';

interface PasswordBoxProps
  extends Omit<TextInputProps, 'style' | 'secureTextEntry' | 'accessibilityLabel'> {
  readonly label: string;
  readonly error?: string | null | undefined;
  readonly inputRef?: Ref<TextInput> | undefined;
  /** « Mot de passe oublié ? », at the end of the label's line. */
  readonly forgot?: { readonly label: string; readonly onPress: () => void };
  /** Beside another one: the eye without its word. */
  readonly compact?: boolean;
}

/**
 * FEAT-055 (SPEC-055-01 R6): a password field as the site and the consoles show it — the eye inside
 * the box, named after the field, and « Mot de passe oublié ? » on the label's line.
 */
export function PasswordBox({
  label,
  error,
  inputRef,
  forgot,
  compact = false,
  ...rest
}: PasswordBoxProps) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={authFields.field}>
      <Text style={authFields.label}>{label}</Text>
      <View>
        <TextInput
          ref={inputRef}
          style={[
            authFields.input,
            { paddingRight: compact ? 48 : 112 },
            error ? authFields.invalid : null,
          ]}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={label}
          {...rest}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? `Masquer : ${label}` : `Afficher : ${label}`}
          onPress={() => setVisible((v) => !v)}
          style={styles.eye}
        >
          <Icon name={visible ? 'eye-off' : 'eye'} color={tokens.color.text.brand} size={16} />
          {compact ? null : <Text style={styles.toggle}>{visible ? 'Masquer' : 'Afficher'}</Text>}
        </Pressable>
      </View>
      <FieldMessage message={error} />
      {/* After the field for the keyboard, drawn on the label's line. */}
      {forgot ? (
        <Pressable accessibilityRole="button" onPress={forgot.onPress} style={styles.forgot}>
          <Text style={styles.forgotText}>{forgot.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  eye: {
    position: 'absolute',
    top: 3,
    right: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.space['1'],
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: tokens.space['2'],
  },
  toggle: { fontSize: tokens.type.size.label, fontWeight: '700', color: tokens.color.text.brand },
  forgot: { position: 'absolute', top: -24, right: 0, minHeight: 44, justifyContent: 'flex-end' },
  forgotText: {
    fontSize: tokens.type.size.label,
    lineHeight: 20,
    fontWeight: '700',
    color: tokens.color.text.brand,
    textDecorationLine: 'underline',
  },
});
