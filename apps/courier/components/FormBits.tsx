import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Linking, StyleSheet, Text, View } from 'react-native';
import { whatsappHelpHref, type PasswordRule } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { useContacts } from '../lib/use-contacts';
import { Icon } from './Icon';

/** FEAT-029 (SPEC-029-02 R6): a message under its field — an icon and the text, announced. */
export function FieldMessage({ message }: { readonly message: string | null | undefined }) {
  if (!message) return null;
  return (
    <View style={styles.message} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="circle-alert" color={tokens.color.state.danger} size={16} />
      <Text style={styles.messageText}>{message}</Text>
    </View>
  );
}

/** FEAT-029 (SPEC-029-03 R6): a new password's rules, ticked green as they are met — grey until then. */
export function PasswordRules({ rules }: { readonly rules: readonly PasswordRule[] }) {
  return (
    <View style={styles.rules}>
      {rules.map((rule) => {
        const met = rule.state === 'met';
        return (
          <View
            key={rule.id}
            style={styles.rule}
            accessible
            accessibilityLabel={`${rule.label} : ${met ? 'fait' : 'à faire'}`}
          >
            <Icon
              name={met ? 'circle-check' : 'circle'}
              color={met ? tokens.color.state.success : tokens.color.text.muted}
              size={16}
            />
            <Text style={[styles.ruleText, met && styles.ruleMet]}>{rule.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/**
 * FEAT-029 (SPEC-029-01 R4): « Besoin d'aide ? Écrivez-nous sur WhatsApp » — no link, no line.
 * FEAT-030 (SPEC-030-04 R4): the number the admin saved; `href`, the build's link, when it makes none.
 */
export function HelpLine({ href: built }: { readonly href: string | null }) {
  const { order } = useContacts();
  const href = whatsappHelpHref(order) ?? built;
  if (!href) return null;
  return (
    <View style={styles.help}>
      <Icon name="message-circle" color={tokens.color.text.secondary} size={16} />
      <Text style={styles.helpText}>
        Besoin d’aide ?{' '}
        <Text
          style={styles.helpLink}
          accessibilityRole="link"
          onPress={() => void Linking.openURL(href)}
        >
          Écrivez-nous sur WhatsApp
        </Text>
      </Text>
    </View>
  );
}

/**
 * FEAT-029 (SPEC-029-04 R7): a step that arrives — slides in by 12 px and fades
 * in, in 0.2 s; not at all when the phone asks for less motion. The parent
 * gives it a new `key` for each step.
 */
export function StepIn({ children }: { readonly children: ReactNode }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        progress.setValue(1);
        return;
      }
      Animated.timing(progress, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    });
    return () => {
      cancelled = true;
    };
  }, [progress]);
  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  message: { flexDirection: 'row', gap: tokens.space['1'], alignItems: 'flex-start' },
  messageText: {
    flex: 1,
    fontSize: tokens.type.size.label,
    fontWeight: '600',
    color: tokens.color.state.danger,
  },
  rules: { gap: tokens.space['1'] },
  rule: { flexDirection: 'row', gap: tokens.space['2'], alignItems: 'flex-start' },
  ruleText: {
    flex: 1,
    fontSize: tokens.type.size.label,
    fontWeight: '600',
    color: tokens.color.text.muted,
  },
  ruleMet: { color: tokens.color.state.success },
  help: {
    flexDirection: 'row',
    gap: tokens.space['2'],
    alignItems: 'flex-start',
    marginTop: tokens.space['4'],
    paddingTop: tokens.space['4'],
    borderTopWidth: 1,
    borderTopColor: tokens.color.border.default,
  },
  helpText: { flex: 1, fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  helpLink: {
    color: tokens.color.text.brand,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
