import type { Ref, RefObject } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import {
  OTHER_NEIGHBOURHOOD,
  VEHICLE_CHOICES,
  birthDateFromInput,
  type CourierField,
  type CourierFieldValues,
} from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import { FieldMessage } from './FormBits';
import { Icon } from './Icon';

/**
 * FEAT-046 (SPEC-046-01 R3, SPEC-046-02 R3): « Votre activité » — the vehicle, the neighbourhood
 * where one works (the list of `GET /geo/neighbourhoods`, then « Autre » and its name), the birth
 * date typed (the app has no calendar), the terms. The same fields for a new account and for an
 * account that becomes a courier; the screen keeps the values and the messages, and puts the
 * cursor on the first one to correct (`refs`: a text box, else the first radio of its group or the
 * box).
 */
export function CourierDetailsFields({
  values,
  birthDateTyped,
  neighbourhoods,
  message,
  onChange,
  onBlur,
  refs,
}: {
  readonly values: CourierFieldValues;
  /** What was typed in the birth date field (« 12/04/2001 »); the values keep `YYYY-MM-DD`. */
  readonly birthDateTyped: string;
  /** null while the list is read; empty when it could not be (« Autre » stays). */
  readonly neighbourhoods: ReadonlyArray<{ readonly id: string; readonly name: string }> | null;
  readonly message: (field: CourierField) => string | undefined;
  readonly onChange: (
    field: CourierField,
    patch: Partial<CourierFieldValues>,
    birthDateTyped?: string,
  ) => void;
  readonly onBlur: (field: CourierField) => void;
  readonly refs: {
    readonly neighbourhoodOther: RefObject<TextInput | null>;
    readonly birthDate: RefObject<TextInput | null>;
    /** The first radio of the vehicle, of the neighbourhood, and the terms' box (SPEC-046-01 « UI »). */
    readonly vehicle: RefObject<View | null>;
    readonly neighbourhood: RefObject<View | null>;
    readonly acceptTerms: RefObject<View | null>;
  };
}) {
  const choices = [
    ...(neighbourhoods ?? []).map((n) => ({ id: n.id, label: n.name })),
    { id: OTHER_NEIGHBOURHOOD, label: 'Autre' },
  ];
  return (
    <View style={styles.fields}>
      <View style={styles.field}>
        <Text style={styles.label} nativeID="vehicle-label">
          Véhicule
        </Text>
        <View style={styles.choices} accessibilityRole="radiogroup" aria-labelledby="vehicle-label">
          {VEHICLE_CHOICES.map((choice, index) => (
            <Choice
              key={choice.id}
              ref={index === 0 ? refs.vehicle : null}
              label={choice.label}
              selected={values.vehicle === choice.id}
              onPress={() => onChange('vehicle', { vehicle: choice.id })}
            />
          ))}
        </View>
        <FieldMessage message={message('vehicle')} />
      </View>

      <View style={styles.field}>
        <Text style={styles.label} nativeID="neighbourhood-label">
          Quartier où vous travaillez
        </Text>
        {neighbourhoods === null ? (
          <Text style={styles.hint}>Chargement des quartiers…</Text>
        ) : null}
        <View
          style={styles.choices}
          accessibilityRole="radiogroup"
          aria-labelledby="neighbourhood-label"
        >
          {choices.map((choice, index) => (
            <Choice
              key={choice.id}
              ref={index === 0 ? refs.neighbourhood : null}
              label={choice.label}
              selected={values.neighbourhood === choice.id}
              onPress={() => onChange('neighbourhood', { neighbourhood: choice.id })}
            />
          ))}
        </View>
        <FieldMessage message={message('neighbourhood')} />
      </View>

      {values.neighbourhood === OTHER_NEIGHBOURHOOD ? (
        <View style={styles.field}>
          <Text style={styles.label}>Nom du quartier</Text>
          <TextInput
            ref={refs.neighbourhoodOther}
            style={[styles.input, message('neighbourhoodOther') ? styles.inputInvalid : null]}
            value={values.neighbourhoodOther}
            onChangeText={(text) => onChange('neighbourhoodOther', { neighbourhoodOther: text })}
            onBlur={() => onBlur('neighbourhoodOther')}
            autoCapitalize="words"
            accessibilityLabel="Nom du quartier"
            aria-invalid={message('neighbourhoodOther') ? true : undefined}
          />
          <FieldMessage message={message('neighbourhoodOther')} />
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={styles.label}>Date de naissance (JJ/MM/AAAA)</Text>
        <TextInput
          ref={refs.birthDate}
          style={[styles.input, message('birthDate') ? styles.inputInvalid : null]}
          value={birthDateTyped}
          onChangeText={(text) =>
            onChange('birthDate', { birthDate: birthDateFromInput(text) }, text)
          }
          onBlur={() => onBlur('birthDate')}
          placeholder="12/04/2001"
          placeholderTextColor={tokens.color.text.muted}
          keyboardType="numbers-and-punctuation"
          autoComplete="birthdate-full"
          accessibilityLabel="Date de naissance (JJ/MM/AAAA)"
          accessibilityHint="Il faut avoir au moins 18 ans."
          aria-invalid={message('birthDate') ? true : undefined}
        />
        <Text style={styles.hint}>Il faut avoir au moins 18 ans.</Text>
        <FieldMessage message={message('birthDate')} />
      </View>

      <View style={styles.field}>
        <Pressable
          ref={refs.acceptTerms}
          style={styles.checkboxRow}
          accessibilityRole="checkbox"
          aria-checked={values.acceptTerms}
          accessibilityState={{ checked: values.acceptTerms }}
          onPress={() => onChange('acceptTerms', { acceptTerms: !values.acceptTerms })}
        >
          <View style={[styles.checkbox, values.acceptTerms ? styles.checkboxOn : null]}>
            {/* SPEC-046-01 « UI »: the tick is drawn (SPEC-033-07), hidden from screen readers:
                the box is named by its words alone. */}
            {values.acceptTerms ? (
              <Icon name="check" color={tokens.color.text.inverse} size={20} />
            ) : null}
          </View>
          <Text style={styles.checkboxLabel}>J’accepte les conditions d’utilisation</Text>
        </Pressable>
        {/* FEAT-053 (SPEC-053-02 R3): the couriers' own texts, over this screen, which keeps what is
            typed. */}
        <View style={styles.texts}>
          <Link href="/terms" push asChild>
            <Pressable accessibilityRole="link" style={styles.termsLink}>
              <Text style={styles.link}>Lire les conditions d’utilisation</Text>
            </Pressable>
          </Link>
          <Link href="/privacy" push asChild>
            <Pressable accessibilityRole="link" style={styles.termsLink}>
              <Text style={styles.link}>Confidentialité</Text>
            </Pressable>
          </Link>
        </View>
        <FieldMessage message={message('acceptTerms')} />
      </View>
    </View>
  );
}

/** A radio chip, as in the dossier's vehicle choice (SPEC-025-01-SC12: the brand, white on it). */
function Choice({
  label,
  selected,
  onPress,
  ref,
}: {
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  /** The group's first radio: where the cursor goes when the group is to correct. */
  readonly ref?: Ref<View>;
}) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="radio"
      // `aria-checked`: what a radio says on a phone and in a browser.
      aria-checked={selected}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.choice, selected ? styles.choiceSelected : null]}
    >
      <Text style={[styles.choiceLabel, selected ? styles.choiceLabelSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fields: { gap: tokens.space['5'] },
  field: { gap: tokens.space['2'] },
  label: { fontSize: tokens.type.size.label, fontWeight: '600', color: tokens.color.text.primary },
  hint: { fontSize: tokens.type.size.caption, color: tokens.color.text.secondary },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space['2'] },
  choice: {
    minHeight: 48,
    paddingHorizontal: tokens.space['4'],
    justifyContent: 'center',
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    backgroundColor: tokens.color.bg.surface,
  },
  choiceSelected: {
    backgroundColor: tokens.color.text.brand,
    borderColor: tokens.color.text.brand,
  },
  choiceLabel: {
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  choiceLabelSelected: { color: tokens.color.text.inverse },
  input: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.md,
    paddingHorizontal: tokens.space['4'],
    fontSize: tokens.type.size.h2,
    color: tokens.color.text.primary,
    backgroundColor: tokens.color.bg.surface,
  },
  inputInvalid: { borderWidth: 2, borderColor: tokens.color.state.danger },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 48,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: tokens.radius.sm,
    borderWidth: 2,
    borderColor: tokens.color.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.color.bg.surface,
  },
  checkboxOn: {
    backgroundColor: tokens.color.text.brand,
    borderColor: tokens.color.text.brand,
  },
  checkboxLabel: { flex: 1, fontSize: tokens.type.size.body, color: tokens.color.text.primary },
  texts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: tokens.space['5'] },
  termsLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.brand,
    textDecorationLine: 'underline',
  },
});
