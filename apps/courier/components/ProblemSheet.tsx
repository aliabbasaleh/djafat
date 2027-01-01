import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';
import {
  BEFORE_PICKUP_PROBLEM,
  PROBLEM_REASONS,
  problemReason,
  type ProblemReason,
} from '../lib/problems';
import { BigButton } from './BigButton';
import { ContactDjafat } from './ContactDjafat';
import { sheetStyles } from './Page';

/**
 * FEAT-033 (SPEC-033-05): « Signaler un problème » — a reason to touch (« Autre » asks for a
 * text), then a confirmation before the delivery is declared failed. Before the pickup the server
 * takes no failure: the sheet says so and offers to call the restaurant (R1, FEAT-033-Q28).
 * Escape closes it in the browser; the Android back button too; « Annuler » and « Fermer » always.
 * FEAT-051 (SPEC-051-02 R2): DJAFAT can be called from here, before declaring anything.
 * FEAT-052 (SPEC-052-05 R4): a box in the middle of a tablet or a computer.
 */
export function ProblemSheet({
  visible,
  busy,
  error,
  canDeclare,
  restaurantPhone,
  onCallRestaurant,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  busy: boolean;
  /** The server refused: « Échec du signalement — réessayez. » */
  error: string | null;
  /** The pickup has begun: the server takes a failure (`canDeclareFailure`). */
  canDeclare: boolean;
  restaurantPhone: string | null;
  onCallRestaurant: () => void;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const wide = sheetStyles(useWindowDimensions().width);
  const [choice, setChoice] = useState<ProblemReason | null>(null);
  const [other, setOther] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  // Each opening starts afresh.
  useEffect(() => {
    if (!visible) return;
    setChoice(null);
    setOther('');
    setMessage(null);
    setConfirming(null);
  }, [visible]);

  function next() {
    const checked = problemReason(choice, other);
    if ('error' in checked) {
      setMessage(checked.error);
      return;
    }
    setMessage(null);
    setConfirming(checked.reason);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={busy ? () => undefined : onClose}
      aria-label="Signaler un problème"
    >
      {/* No « tap beside to close »: the browser's focus trap would land on that unnamed area. */}
      {/* On an iPhone the keyboard (« Précisez ») would cover the field and « Continuer ». */}
      <KeyboardAvoidingView
        style={[styles.backdrop, wide.veil]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[styles.sheet, wide.sheet, { paddingBottom: insets.bottom + tokens.space['4'] }]}
        >
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            {!canDeclare ? (
              <>
                <Text accessibilityRole="header" style={styles.title}>
                  Que se passe-t-il ?
                </Text>
                <Text style={styles.text}>{BEFORE_PICKUP_PROBLEM}</Text>
                {restaurantPhone ? (
                  <BigButton
                    label="Appeler le restaurant"
                    icon="phone"
                    onPress={onCallRestaurant}
                  />
                ) : null}
                <ContactDjafat />
                <BigButton label="Fermer" variant="ghost" onPress={onClose} />
              </>
            ) : confirming === null ? (
              <>
                <Text accessibilityRole="header" style={styles.title}>
                  Que se passe-t-il ?
                </Text>
                <View accessibilityRole="radiogroup" accessibilityLabel="Raison du problème">
                  {PROBLEM_REASONS.map((reason) => {
                    const selected = choice === reason;
                    return (
                      <Pressable
                        key={reason}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        aria-checked={selected}
                        onPress={() => {
                          setChoice(reason);
                          setMessage(null);
                        }}
                        style={[styles.reason, selected && styles.reasonSelected]}
                      >
                        <View style={[styles.radio, selected && styles.radioSelected]}>
                          {selected ? <View style={styles.radioDot} /> : null}
                        </View>
                        <Text style={styles.reasonText}>{reason}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {choice === 'Autre' ? (
                  <View style={styles.field}>
                    <Text nativeID="problem-other" style={styles.label}>
                      Précisez
                    </Text>
                    <TextInput
                      value={other}
                      onChangeText={(text) => {
                        setOther(text);
                        setMessage(null);
                      }}
                      accessibilityLabel="Précisez"
                      aria-labelledby="problem-other"
                      multiline
                      autoFocus
                      style={styles.input}
                    />
                  </View>
                ) : null}
                {message ? (
                  <Text style={styles.error} accessibilityRole="alert" aria-live="assertive">
                    {message}
                  </Text>
                ) : null}
                <BigButton label="Continuer" onPress={next} />
                <ContactDjafat />
                <BigButton label="Annuler" variant="ghost" onPress={onClose} />
              </>
            ) : (
              <>
                <Text accessibilityRole="header" style={styles.title}>
                  Déclarer cette livraison en échec ?
                </Text>
                <Text style={styles.text}>DJAFAT sera prévenu.</Text>
                <Text style={styles.text}>Raison : {confirming}</Text>
                {error ? (
                  <Text style={styles.error} accessibilityRole="alert" aria-live="assertive">
                    {error}
                  </Text>
                ) : null}
                <BigButton
                  label="Déclarer l’échec"
                  variant="danger"
                  loading={busy}
                  onPress={() => onConfirm(confirming)}
                />
                <BigButton label="Annuler" variant="secondary" disabled={busy} onPress={onClose} />
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: tokens.color.overlay.scrim,
  },
  sheet: {
    width: '100%',
    maxHeight: '90%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: tokens.color.bg.surface,
  },
  content: { padding: tokens.space['4'], gap: tokens.space['3'] },
  title: { fontSize: tokens.type.size.h2, fontWeight: '800', color: tokens.color.text.primary },
  text: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 56,
    paddingHorizontal: tokens.space['3'],
    marginBottom: tokens.space['2'],
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.md,
  },
  reasonSelected: {
    borderWidth: 2,
    borderColor: tokens.color.text.primary,
    backgroundColor: tokens.color.brand.soft,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: tokens.color.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: tokens.color.text.primary },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: tokens.color.text.primary,
  },
  reasonText: {
    flex: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  field: { gap: tokens.space['1'] },
  label: { fontSize: tokens.type.size.label, fontWeight: '600', color: tokens.color.text.primary },
  input: {
    minHeight: 88,
    padding: tokens.space['3'],
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    borderRadius: tokens.radius.md,
    fontSize: 16,
    color: tokens.color.text.primary,
    textAlignVertical: 'top',
  },
  error: { fontSize: tokens.type.size.body, fontWeight: '600', color: tokens.color.state.danger },
});
