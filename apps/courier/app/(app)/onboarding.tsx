import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';
import { AppState, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import {
  COURIER_VEHICLES,
  MOBILE_MONEY_PROVIDERS,
  type CourierDocumentKind,
  type CourierItem,
  type CourierVehicle,
  type MobileMoneyProvider,
} from '@djafat/core';
import {
  ApiClientError,
  pendingView,
  personNameError,
  phoneFieldError,
  phoneForField,
  type CourierApplication,
} from '@djafat/sdk';
import { ApplicationPending } from '../../components/ApplicationPending';
import { BrandBar } from '../../components/BrandBar';
import { Columns } from '../../components/Page';
import { Screen } from '../../components/Screen';
import { BigButton } from '../../components/BigButton';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { PhoneInput } from '../../components/PhoneInput';
import { PhotoSourceSheet } from '../../components/PhotoSourceSheet';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { useCourierLive } from '../../lib/courier-live';
import {
  ITEM_LABELS,
  PHOTO_LABELS,
  PROVIDER_LABELS,
  VEHICLE_LABELS,
  VEHICLE_ICONS,
  applicationBanner,
  applicationErrorMessage,
  canEdit,
  canSubmit,
  fileProgress,
  itemState,
  photosOfItem,
  vehicleChangeDropsPhotos,
} from '../../lib/application';

/**
 * FEAT-022 (SPEC-022-06, FEAT-022-VIS05): « Avant votre première course ».
 * A courier who signed up fills the items of their vehicle, sends them for
 * validation, and cannot go online until DJAFAT approved them. Every item
 * says its state in words; the photos come from the camera or the gallery
 * (a choice sheet).
 *
 * FEAT-052 (SPEC-052-04): once sent, the page that thanks and follows the demand
 * (`ApplicationPending`) opens instead, at every sign-in, until DJAFAT decides; « Voir mon dossier »
 * shows the list to read, « Suivre ma demande » comes back. The decision is read again every minute
 * and when the app comes back in front.
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [application, setApplication] = useState<CourierApplication | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<CourierItem | 'vehicle' | null>(null);
  /** R3: a switch to a bicycle or on foot that would delete photos already sent waits for « Oui ». */
  const [confirmVehicle, setConfirmVehicle] = useState<CourierVehicle | null>(null);
  const [sheetFor, setSheetFor] = useState<CourierDocumentKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** SPEC-052-04 R3: « Voir mon dossier » while DJAFAT checks it. */
  const [reading, setReading] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const { reload } = useCourierLive();

  /** `quiet`: a re-read behind the page on show — without an answer, the page stays as it is. */
  const load = useCallback(
    async (quiet = false) => {
      try {
        const mine = await api.courier.application.get();
        setFailed(false);
        if (mine.status === 'approved') {
          // The tabs look at the shared state: read again first, or they would send back here.
          await reload();
          router.replace('/home');
          return;
        }
        setApplication(mine);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          await signOut();
          return;
        }
        // No application: a courier created by the team works as before (SPEC-022-06 R5).
        if (err instanceof ApiClientError && err.code === 'APPLICATION_NOT_FOUND') {
          router.replace('/home');
          return;
        }
        if (!quiet) setFailed(true);
      }
    },
    [reload, router, signOut],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const waiting = application?.status === 'pending_review';
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void load(true), PENDING_READ_EVERY_MS);
    const front = AppState.addEventListener('change', (next) => {
      if (next === 'active') void load(true);
    });
    return () => {
      clearInterval(timer);
      front.remove();
    };
  }, [waiting, load]);

  async function run(change: () => Promise<CourierApplication>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      setApplication(await change());
      return true;
    } catch (err) {
      setError(applicationErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function changeVehicle(vehicle: CourierVehicle) {
    setConfirmVehicle(null);
    void run(() => api.courier.application.update({ vehicle })).then((ok) => ok && setOpen(null));
  }

  if (failed) {
    return (
      <Screen scroll={false}>
        <Text style={styles.subtle}>Connexion au serveur impossible.</Text>
        <BigButton label="Réessayer" onPress={() => void load()} />
      </Screen>
    );
  }
  if (!application) {
    return (
      <Screen scroll={false}>
        <Text style={styles.subtle}>Chargement…</Text>
      </Screen>
    );
  }

  const editable = canEdit(application);
  const banner = applicationBanner(application);
  const progress = fileProgress(application);
  const pending = pendingView('courier', application, user?.fullName);

  if (pending && !reading) {
    return (
      <Framed onSignOut={() => void signOut()}>
        <Screen key="pending">
          <ApplicationPending
            view={pending}
            justSent={justSent}
            onSee={() => {
              setJustSent(false);
              setReading(true);
            }}
          />
        </Screen>
      </Framed>
    );
  }

  return (
    <Framed onSignOut={() => void signOut()}>
      <Screen key="file">
        <Columns
          weights={[2, 3]}
          main={
            <>
              <Text accessibilityRole="header" style={styles.title}>
                Avant votre première course
              </Text>
              {user?.fullName ? <Text style={styles.subtle}>{user.fullName}</Text> : null}
              <View style={styles.banner}>
                <Badge
                  tone={banner.tone}
                  label={banner.text}
                  {...(banner.icon ? { icon: banner.icon } : {})}
                />
              </View>

              <ItemRow
                title={`Véhicule : ${application.vehicle ? VEHICLE_LABELS[application.vehicle] : 'à choisir'}`}
                state={editable ? 'Changer' : ''}
                icon={
                  application.vehicle ? VEHICLE_ICONS[application.vehicle] : 'circle-question-mark'
                }
                onPress={
                  editable ? () => setOpen(open === 'vehicle' ? null : 'vehicle') : undefined
                }
              />
              {open === 'vehicle' && editable ? (
                <View style={styles.panel}>
                  <View
                    style={styles.choices}
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Véhicule"
                  >
                    {COURIER_VEHICLES.map((vehicle) => (
                      <Choice
                        key={vehicle}
                        label={VEHICLE_LABELS[vehicle]}
                        selected={application.vehicle === vehicle}
                        onPress={() =>
                          vehicleChangeDropsPhotos(application, vehicle)
                            ? setConfirmVehicle(vehicle)
                            : changeVehicle(vehicle)
                        }
                      />
                    ))}
                  </View>
                  {confirmVehicle ? (
                    <View style={styles.confirm} accessibilityRole="alert" aria-live="polite">
                      <Text style={styles.rowTitle}>
                        Passer à {VEHICLE_LABELS[confirmVehicle]} ?
                      </Text>
                      <Text style={styles.note}>
                        Les photos du permis et des papiers du véhicule déjà envoyées seront
                        supprimées.
                      </Text>
                      <BigButton
                        label={`Oui, passer à ${VEHICLE_LABELS[confirmVehicle]}`}
                        variant="danger"
                        loading={busy}
                        onPress={() => changeVehicle(confirmVehicle)}
                      />
                      <BigButton
                        label={`Non, garder ${application.vehicle ? VEHICLE_LABELS[application.vehicle] : 'mon véhicule'}`}
                        variant="ghost"
                        onPress={() => setConfirmVehicle(null)}
                      />
                    </View>
                  ) : null}
                  <Text style={styles.note}>
                    À vélo ou à pied : ni permis ni papiers du véhicule (leurs photos sont alors
                    supprimées).
                  </Text>
                </View>
              ) : null}
              {pending ? (
                <BigButton
                  label="Suivre ma demande"
                  variant="secondary"
                  icon="arrow-left"
                  onPress={() => setReading(false)}
                />
              ) : null}
            </>
          }
          side={
            <>
              <View style={styles.progress}>
                <Text style={styles.progressText}>{progress.text}</Text>
                <View style={styles.track}>
                  <View
                    style={[styles.fill, { width: `${Math.round(progress.fraction * 100)}%` }]}
                  />
                </View>
              </View>
              <View style={styles.list}>
                {application.items.map(({ item, done }) => {
                  const label = ITEM_LABELS[item];
                  const state = itemState(done);
                  return (
                    <View key={item}>
                      <ItemRow
                        title={label.title}
                        note={label.note}
                        icon={state.icon}
                        iconColor={done ? tokens.color.state.success : tokens.color.text.muted}
                        state={state.words}
                        onPress={editable ? () => setOpen(open === item ? null : item) : undefined}
                      />
                      {open === item && editable ? (
                        <ItemEditor
                          item={item}
                          application={application}
                          busy={busy}
                          onPhoto={(kind) => setSheetFor(kind)}
                          onSave={(change) =>
                            void run(() => api.courier.application.update(change)).then(
                              (ok) => ok && setOpen(null),
                            )
                          }
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>

              {error ? (
                <Text
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  aria-live="polite"
                  style={styles.error}
                >
                  {error}
                </Text>
              ) : null}

              {editable ? (
                <BigButton
                  label="Envoyer pour validation"
                  onPress={() => {
                    setReading(false);
                    void run(() => api.courier.application.submit()).then(setJustSent);
                  }}
                  disabled={!canSubmit(application)}
                  loading={busy}
                />
              ) : (
                <BigButton label="Actualiser" variant="secondary" onPress={() => void load()} />
              )}

              <View style={styles.online}>
                <BigButton
                  label="En ligne"
                  variant="secondary"
                  disabled
                  onPress={() => undefined}
                  hint="Impossible tant que DJAFAT ne vous a pas validé."
                  describedBy="online-why"
                />
                <Text nativeID="online-why" style={styles.note}>
                  Impossible tant que DJAFAT ne vous a pas validé.
                </Text>
              </View>
            </>
          }
        />

        <PhotoSourceSheet
          kind={sheetFor}
          onClose={() => setSheetFor(null)}
          onError={setError}
          onPicked={(kind, photo) =>
            void run(() => api.courier.application.uploadPhoto(kind, photo))
          }
        />
      </Screen>
    </Framed>
  );
}

/** How often the decision is read again while the page is open (the restaurant's console too). */
const PENDING_READ_EVERY_MS = 60_000;

/** The brand's bar over the screen: it takes the phone's top inset, the screen under it none. */
function Framed({
  onSignOut,
  children,
}: {
  readonly onSignOut: () => void;
  readonly children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.framed}>
      <BrandBar onSignOut={onSignOut} />
      <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
        {children}
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

function ItemRow({
  title,
  note,
  icon,
  iconColor = tokens.color.text.primary,
  state,
  onPress,
}: {
  title: string;
  note?: string | undefined;
  /** FEAT-033 (SPEC-033-07 R2): a drawn icon — decoration, the state says it in words. */
  icon: IconName;
  iconColor?: string;
  state: string;
  onPress?: (() => void) | undefined;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}${state ? ` : ${state}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && onPress ? styles.pressed : null]}
    >
      <View style={styles.mark}>
        <Icon name={icon} color={iconColor} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {note ? <Text style={styles.note}>({note})</Text> : null}
      </View>
      {state ? <Text style={styles.rowState}>{state}</Text> : null}
    </Pressable>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      // `aria-checked`: what a radio says on a phone and in a browser (aria-selected is not a radio's state).
      aria-checked={selected}
      onPress={onPress}
      style={[styles.choice, selected ? styles.choiceSelected : null]}
    >
      <Text style={[styles.choiceLabel, selected ? styles.choiceLabelSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ItemEditor({
  item,
  application,
  busy,
  onPhoto,
  onSave,
}: {
  item: CourierItem;
  application: CourierApplication;
  busy: boolean;
  onPhoto: (kind: CourierDocumentKind) => void;
  onSave: (change: Parameters<typeof api.courier.application.update>[0]) => void;
}) {
  const [provider, setProvider] = useState<MobileMoneyProvider>(
    application.mobileMoney?.provider ?? 'airtel',
  );
  // SPEC-024-02 R1, R4: a stored Chad number comes back as its 8 digits, behind « +235 ».
  const [number, setNumber] = useState(phoneForField(application.mobileMoney?.number));
  const [name, setName] = useState(application.emergencyContact?.name ?? '');
  const [phone, setPhone] = useState(phoneForField(application.emergencyContact?.phone));
  /** FEAT-024: a field refused before sending — said right under that field, in the server's words. */
  const [invalid, setInvalid] = useState<{
    field: 'number' | 'name' | 'phone';
    message: string;
  } | null>(null);
  const messageFor = (field: 'number' | 'name' | 'phone') =>
    invalid?.field === field ? invalid.message : null;
  /** The refused field takes the focus (review of FEAT-024, round 2, note 3). */
  const refs = {
    number: useRef<TextInput>(null),
    name: useRef<TextInput>(null),
    phone: useRef<TextInput>(null),
  };
  const refuse = (field: 'number' | 'name' | 'phone', message: string) => {
    setInvalid({ field, message });
    refs[field].current?.focus();
  };
  const nameMessage = messageFor('name');

  if (item === 'mobile_money') {
    return (
      <View style={styles.panel}>
        <View
          style={styles.choices}
          accessibilityRole="radiogroup"
          accessibilityLabel="Opérateur Mobile Money"
        >
          {MOBILE_MONEY_PROVIDERS.map((p) => (
            <Choice
              key={p}
              label={PROVIDER_LABELS[p]}
              selected={provider === p}
              onPress={() => setProvider(p)}
            />
          ))}
        </View>
        <Text style={styles.label}>Numéro</Text>
        {/* FEAT-024 (SPEC-024-02 R4): a Chad mobile only — « +235 » always shows. */}
        <PhoneInput
          label="Numéro Mobile Money"
          use="mobile_money"
          inputStyle={styles.input}
          inputRef={refs.number}
          error={messageFor('number')}
          value={number}
          onChangeText={(text) => {
            setNumber(text);
            setInvalid(null);
          }}
          placeholder="66 12 34 56"
        />
        <BigButton
          label="Enregistrer"
          loading={busy}
          onPress={() => {
            const why = phoneFieldError(number, 'mobile_money', 'Indiquez le numéro Mobile Money.');
            if (why) {
              refuse('number', why);
              return;
            }
            onSave({ mobileMoney: { provider, number } });
          }}
        />
      </View>
    );
  }
  if (item === 'emergency_contact') {
    return (
      <View style={styles.panel}>
        <Text style={styles.label}>Nom de la personne à prévenir</Text>
        <TextInput
          ref={refs.name}
          accessibilityLabel="Nom de la personne à prévenir"
          style={styles.input}
          value={name}
          onChangeText={(text) => {
            setName(text);
            setInvalid(null);
          }}
          autoCapitalize="words"
          aria-invalid={nameMessage ? true : undefined}
        />
        {nameMessage ? (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            aria-live="polite"
            style={styles.error}
          >
            {nameMessage}
          </Text>
        ) : null}
        <Text style={styles.label}>Son téléphone</Text>
        {/* FEAT-024 (SPEC-024-02 R3): a number to call — foreign or fixed allowed. */}
        <PhoneInput
          label="Téléphone de la personne à prévenir"
          use="contact"
          inputStyle={styles.input}
          inputRef={refs.phone}
          error={messageFor('phone')}
          value={phone}
          onChangeText={(text) => {
            setPhone(text);
            setInvalid(null);
          }}
          placeholder="99 12 34 56"
        />
        <BigButton
          label="Enregistrer"
          loading={busy}
          onPress={() => {
            // SPEC-024-03 R3: a person's name, letters only — each message under its own field.
            const nameWhy = personNameError(name, 'Écrivez le nom de la personne à prévenir.');
            if (nameWhy) {
              refuse('name', nameWhy);
              return;
            }
            const phoneWhy = phoneFieldError(phone, 'contact', 'Indiquez son téléphone.');
            if (phoneWhy) {
              refuse('phone', phoneWhy);
              return;
            }
            onSave({ emergencyContact: { name, phone } });
          }}
        />
      </View>
    );
  }
  return (
    <View style={styles.panel}>
      {photosOfItem(application, item).map((photo) => (
        <ItemRow
          key={photo.kind}
          title={PHOTO_LABELS[photo.kind]}
          icon={photo.uploaded ? 'circle-check' : 'camera'}
          iconColor={photo.uploaded ? tokens.color.state.success : tokens.color.text.primary}
          state={photo.uploaded ? 'Remplacer' : 'Ajouter'}
          onPress={busy ? undefined : () => onPhoto(photo.kind)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  framed: { flex: 1, backgroundColor: tokens.color.bg.canvas },
  progress: { gap: tokens.space['2'] },
  progressText: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: tokens.color.border.default,
  },
  fill: { height: '100%', borderRadius: 4, backgroundColor: tokens.color.state.success },
  title: { fontSize: tokens.type.size.h1, fontWeight: '700', color: tokens.color.text.primary },
  subtle: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  banner: { marginVertical: tokens.space['1'] },
  list: { gap: tokens.space['2'] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['3'],
    minHeight: 56,
    paddingHorizontal: tokens.space['3'],
    paddingVertical: tokens.space['2'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.bg.surface,
  },
  pressed: { opacity: 0.85 },
  mark: { width: 28, alignItems: 'center' },
  rowText: { flex: 1 },
  rowTitle: {
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.primary,
  },
  rowState: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  note: { fontSize: tokens.type.size.label, color: tokens.color.text.muted },
  panel: {
    gap: tokens.space['2'],
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space['2'] },
  confirm: {
    gap: tokens.space['2'],
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.state.dangerBg,
  },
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
  label: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  input: {
    minHeight: 48,
    paddingHorizontal: tokens.space['3'],
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.color.border.strong,
    backgroundColor: tokens.color.bg.surface,
    color: tokens.color.text.primary,
    fontSize: tokens.type.size.body,
  },
  error: {
    color: tokens.color.state.danger,
    fontSize: tokens.type.size.body,
    marginBottom: tokens.space['3'],
  },
  online: { marginTop: tokens.space['4'], gap: tokens.space['2'], alignItems: 'stretch' },
});
