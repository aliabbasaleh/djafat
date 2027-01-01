import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { AppState, Linking, StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { CourierVoiceNote, Delivery } from '@djafat/sdk';
import { ApiClientError, whatsappNumberText } from '@djafat/sdk';
import { Columns } from '../../components/Page';
import { Screen } from '../../components/Screen';
import { BigButton } from '../../components/BigButton';
import { CodeBoxes } from '../../components/CodeBoxes';
import { CollectBox } from '../../components/CollectBox';
import { ContactDjafat } from '../../components/ContactDjafat';
import { DeliveryMap } from '../../components/DeliveryMap';
import { ProblemSheet } from '../../components/ProblemSheet';
import { IconText } from '../../components/IconText';
import { StepBar } from '../../components/StepBar';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { COLLECT_FIRST_RETRY_MS, COLLECT_REFRESH_MS, collectOf } from '../../lib/collect';
import { inProgress } from '../../lib/home';
import { useLastPosition } from '../../lib/location';
import { newIdempotencyKey } from '../../lib/idempotency';
import { mapPoints } from '../../lib/map';
import { NOTE_TEXT } from '../../lib/note-playback';
import { canDeclareFailure } from '../../lib/problems';
import {
  arrivalsOf,
  codeComplete,
  deliverErrorMessage,
  needsDjafat,
  NO_ARRIVAL,
  rememberArrival,
  stepView,
  type Arrivals,
} from '../../lib/steps';
import { playNote } from '../../lib/voice-note';

type LoadState = 'loading' | 'ready' | 'error' | 'none';

/**
 * The delivery in progress (Bloc 11, docs/04 §4.7), one step at a time (FEAT-033, SPEC-033-04):
 * go to the restaurant → collect the order → go to the customer → hand it over with the 4-digit
 * code the customer reads out. Each step shows the map, the stop in progress (its name, address,
 * a call button, the door hint and the voice note at the customer's), the money to take at the
 * door (FEAT-051, SPEC-051-01), and one big action; « Je suis au restaurant » and « Je suis
 * arrivé » are kept by the phone (FEAT-033-Q14). The position is reported by
 * `CourierLiveProvider` while the courier is `busy` — see `lib/location.ts`.
 */
export default function DeliveryScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const position = useLastPosition();
  const [state, setState] = useState<LoadState>('loading');
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [arrivals, setArrivals] = useState<Arrivals>(NO_ARRIVAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** FEAT-051 (SPEC-051-02 R2): the refusal says « appelez DJAFAT »: the number is beside it. */
  const [callDjafat, setCallDjafat] = useState(false);
  const [code, setCode] = useState('');
  const [problemOpen, setProblemOpen] = useState(false);
  const [problemError, setProblemError] = useState<string | null>(null);
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteMsg, setNoteMsg] = useState<string | null>(null);
  /** The note read once: pressed again, it plays at once (and a browser still sees the gesture). */
  const note = useRef<{ readonly deliveryId: string; readonly sound: CourierVoiceNote } | null>(
    null,
  );

  /** The last read asked: an older answer arriving after a newer one is dropped (as in `courier-live`). */
  const lastRead = useRef(0);

  /** `quiet`: what is on screen stays when the read fails (FEAT-051, SPEC-051-01 R3). */
  const load = useCallback(
    async (quiet = false) => {
      const read = ++lastRead.current;
      try {
        const current = inProgress(await api.courier.deliveries.listActive());
        if (read !== lastRead.current) return;
        setDelivery(current);
        if (current) setArrivals(arrivalsOf(current.id));
        setState(current ? 'ready' : 'none');
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 401) {
          await signOut();
          return;
        }
        if (!quiet && read === lastRead.current) setState('error');
      }
    },
    [signOut],
  );

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * FEAT-051 (SPEC-051-01 R3): the customer can announce a transfer while the courier is at the
   * door, DJAFAT can cancel the order, and nothing tells this screen: it reads the delivery again
   * every 20 s and each time the app is back in front (a call, the map). Just after the acceptance
   * the order follows a moment later: one more read after 3 s when its money is not known yet.
   */
  const shown = state === 'ready' && delivery !== null;
  const moneyUnknown = delivery !== null && collectOf(delivery, true) === null;
  useEffect(() => {
    if (!shown) return;
    const soon = moneyUnknown ? setTimeout(() => void load(true), COLLECT_FIRST_RETRY_MS) : null;
    const timer = setInterval(() => void load(true), COLLECT_REFRESH_MS);
    const back = AppState.addEventListener('change', (now) => {
      if (now === 'active') void load(true);
    });
    return () => {
      if (soon) clearTimeout(soon);
      clearInterval(timer);
      back.remove();
    };
  }, [shown, moneyUnknown, load]);

  // The position is reported by `CourierLiveProvider` while the server holds the courier `busy`
  // (FEAT-033-Q29), whichever screen is open.

  function arrive(where: 'restaurant' | 'customer') {
    if (!delivery) return;
    setError(null);
    setArrivals(rememberArrival(delivery.id, where));
    if (where === 'customer') void load(true);
  }

  async function confirmPickup() {
    if (!delivery) return;
    setBusy(true);
    setError(null);
    try {
      await api.courier.deliveries.pickup(delivery.id, newIdempotencyKey());
      await load();
    } catch {
      setError('Échec de la confirmation de récupération.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelivery() {
    if (!delivery || !codeComplete(code)) return;
    setBusy(true);
    setError(null);
    setCallDjafat(false);
    try {
      await api.courier.deliveries.deliver(delivery.id, code, newIdempotencyKey());
      // FEAT-026: back to the tabs left open below (the Accueil), or to them when opened directly.
      router.dismissTo('/home');
    } catch (err) {
      // R4: only a refused code says « Code invalide » (too many, no network: their own words).
      setError(deliverErrorMessage(err));
      setCallDjafat(needsDjafat(err));
    } finally {
      setBusy(false);
    }
  }

  /** FEAT-018 — the customer's ≤ 10 s voice note (« portail bleu après la boutique »), on a phone too (FEAT-051). */
  async function playVoiceNote() {
    if (!delivery) return;
    setNoteMsg(null);
    setNoteBusy(true);
    try {
      if (note.current?.deliveryId !== delivery.id) {
        const sound = await api.courier.deliveries.getVoiceNote(delivery.id);
        if (!sound) {
          setNoteMsg(NOTE_TEXT.removed);
          return;
        }
        note.current = { deliveryId: delivery.id, sound };
      }
      await playNote(note.current.sound);
    } catch {
      setNoteMsg(NOTE_TEXT.unreadable);
    } finally {
      setNoteBusy(false);
    }
  }

  /** SPEC-033-05 R4: the reason chosen and confirmed in the sheet. */
  async function declareFailure(reason: string) {
    if (!delivery) return;
    setBusy(true);
    setProblemError(null);
    try {
      await api.courier.deliveries.fail(delivery.id, reason, newIdempotencyKey());
      setProblemOpen(false);
      router.dismissTo('/home');
    } catch {
      setProblemError('Échec du signalement — réessayez.');
    } finally {
      setBusy(false);
    }
  }

  if (state === 'loading') {
    return (
      <Screen scroll={false}>
        <Text style={styles.subtle}>Chargement…</Text>
      </Screen>
    );
  }
  const view = delivery ? stepView(delivery, arrivals) : null;
  if (state === 'none' || (state === 'ready' && !view)) {
    return (
      <Screen scroll={false}>
        <Text style={styles.subtle}>Aucune livraison en cours.</Text>
        <BigButton label="Retour" onPress={() => router.dismissTo('/home')} />
      </Screen>
    );
  }
  if (state === 'error' || !delivery || !view) {
    return (
      <Screen scroll={false}>
        <Text style={styles.subtle}>Connexion au serveur impossible.</Text>
        <BigButton label="Réessayer" onPress={() => void load()} />
      </Screen>
    );
  }

  const points = mapPoints(delivery.context, view.step, position);
  const phone = view.stop.phone;

  return (
    <Screen>
      <Columns
        weights={[1, 1]}
        main={
          <>
            <StepBar view={view} />

            {/* A new stop starts on the framed view (R5): the scale chosen for the last one does not follow. */}
            {points.length > 0 ? <DeliveryMap key={view.stop.kind} points={points} /> : null}
          </>
        }
        side={
          <>
            <View style={styles.card}>
              <Text style={styles.stopKind}>
                {view.stop.kind === 'restaurant' ? 'Restaurant' : 'Client'}
              </Text>
              <Text style={styles.stopName}>{view.stop.name}</Text>
              {view.stop.address ? (
                <IconText icon="map-pin" color={tokens.color.text.secondary}>
                  {view.stop.address}
                </IconText>
              ) : null}
              {view.newCustomer ? (
                <View style={styles.warning}>
                  <IconText icon="phone-call" color={tokens.color.state.warning} strong>
                    {view.newCustomer}
                  </IconText>
                </View>
              ) : null}
              {view.doorHint ? (
                <View style={styles.doorHint}>
                  <Text style={styles.doorHintLabel}>Indication pour le portail</Text>
                  <IconText icon="door-open" color={tokens.color.text.primary} strong>
                    {view.doorHint}
                  </IconText>
                </View>
              ) : null}
              {phone ? (
                <View style={styles.call}>
                  <BigButton
                    label={view.stop.callLabel}
                    icon="phone"
                    variant="secondary"
                    hint={whatsappNumberText(phone)}
                    onPress={() => void Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`)}
                  />
                  <Text style={styles.phone}>{whatsappNumberText(phone)}</Text>
                </View>
              ) : null}
              {view.voiceNote ? (
                <View style={styles.call}>
                  <BigButton
                    label={view.voiceNote}
                    icon="play"
                    variant="secondary"
                    onPress={() => void playVoiceNote()}
                    loading={noteBusy}
                  />
                  {noteMsg ? <Text style={styles.subtle}>{noteMsg}</Text> : null}
                </View>
              ) : null}
              <View style={styles.feeRow}>
                <Text style={styles.feeLabel}>Gain de la course</Text>
                <Text style={styles.fee}>{view.fee}</Text>
              </View>
            </View>

            {view.collect ? <CollectBox collect={view.collect} /> : null}

            {error ? (
              <View style={styles.errorBox} accessibilityRole="alert" aria-live="assertive">
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}
            {error && callDjafat ? <ContactDjafat /> : null}

            {view.action.kind === 'arrive-restaurant' ? (
              <BigButton label={view.action.label} onPress={() => arrive('restaurant')} />
            ) : null}
            {view.action.kind === 'pickup' ? (
              <BigButton
                label={view.action.label}
                onPress={() => void confirmPickup()}
                loading={busy}
              />
            ) : null}
            {view.action.kind === 'arrive-customer' ? (
              <BigButton label={view.action.label} onPress={() => arrive('customer')} />
            ) : null}
            {view.action.kind === 'code' ? (
              <View style={styles.code}>
                <CodeBoxes
                  length={4}
                  value={code}
                  onChange={(typed) => {
                    setCode(typed);
                    setError(null);
                  }}
                />
                <Text style={styles.subtle}>Demandez au client son code à 4 chiffres.</Text>
                <BigButton
                  label={view.action.label}
                  onPress={() => void confirmDelivery()}
                  loading={busy}
                  disabled={!codeComplete(code)}
                />
              </View>
            ) : null}

            <BigButton
              label="Signaler un problème"
              variant="ghost"
              onPress={() => {
                setProblemError(null);
                setProblemOpen(true);
              }}
            />
          </>
        }
      />

      <ProblemSheet
        visible={problemOpen}
        busy={busy}
        error={problemError}
        canDeclare={canDeclareFailure(delivery.status)}
        restaurantPhone={delivery.context?.restaurantPhone ?? null}
        onCallRestaurant={() => {
          const number = delivery.context?.restaurantPhone;
          if (number) void Linking.openURL(`tel:${number.replace(/\s+/g, '')}`);
        }}
        onClose={() => setProblemOpen(false)}
        onConfirm={(reason) => void declareFailure(reason)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtle: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  card: {
    gap: tokens.space['3'],
    padding: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  stopKind: {
    fontSize: tokens.type.size.label,
    fontWeight: '700',
    color: tokens.color.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stopName: {
    fontSize: tokens.type.size.h2,
    fontWeight: '800',
    color: tokens.color.text.primary,
    marginTop: -6,
  },
  warning: {
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.state.warningBg,
  },
  doorHint: {
    gap: tokens.space['1'],
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.brand.soft,
  },
  doorHintLabel: {
    fontSize: tokens.type.size.label,
    fontWeight: '700',
    color: tokens.color.text.brand,
  },
  call: { gap: tokens.space['1'] },
  phone: {
    fontSize: tokens.type.size.label,
    color: tokens.color.text.secondary,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: tokens.space['3'],
    borderTopWidth: 1,
    borderTopColor: tokens.color.border.default,
  },
  feeLabel: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  fee: {
    fontSize: tokens.type.size.h2,
    fontWeight: '800',
    color: tokens.color.text.primary,
    fontVariant: ['tabular-nums'],
  },
  errorBox: {
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.state.dangerBg,
  },
  errorText: {
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.state.danger,
  },
  code: { gap: tokens.space['3'] },
});
