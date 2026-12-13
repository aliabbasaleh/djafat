import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { Delivery } from '@djafat/sdk';
import { ApiClientError, whatsappNumberText } from '@djafat/sdk';
import { Screen } from '../../components/Screen';
import { BigButton } from '../../components/BigButton';
import { CodeBoxes } from '../../components/CodeBoxes';
import { DeliveryMap } from '../../components/DeliveryMap';
import { ProblemSheet } from '../../components/ProblemSheet';
import { IconText } from '../../components/IconText';
import { StepBar } from '../../components/StepBar';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { inProgress } from '../../lib/home';
import { useLastPosition } from '../../lib/location';
import { newIdempotencyKey } from '../../lib/idempotency';
import { mapPoints } from '../../lib/map';
import { canDeclareFailure } from '../../lib/problems';
import {
  arrivalsOf,
  codeComplete,
  deliverErrorMessage,
  NO_ARRIVAL,
  rememberArrival,
  stepView,
  type Arrivals,
} from '../../lib/steps';

type LoadState = 'loading' | 'ready' | 'error' | 'none';

/**
 * The delivery in progress (Bloc 11, docs/04 §4.7), one step at a time (FEAT-033, SPEC-033-04):
 * go to the restaurant → collect the order → go to the customer → hand it over with the 4-digit
 * code the customer reads out. Each step shows the map, the stop in progress (its name, address,
 * a call button, the door hint and the voice note at the customer's), and one big action; « Je
 * suis au restaurant » and « Je suis arrivé » are kept by the phone (FEAT-033-Q14). The position
 * is reported by `CourierLiveProvider` while the courier is `busy` — see `lib/location.ts`.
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
  const [code, setCode] = useState('');
  const [problemOpen, setProblemOpen] = useState(false);
  const [problemError, setProblemError] = useState<string | null>(null);
  const [noteBusy, setNoteBusy] = useState(false);
  const [noteMsg, setNoteMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const current = inProgress(await api.courier.deliveries.listActive());
      setDelivery(current);
      if (current) setArrivals(arrivalsOf(current.id));
      setState(current ? 'ready' : 'none');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        await signOut();
        return;
      }
      setState('error');
    }
  }, [signOut]);

  useEffect(() => {
    void load();
  }, [load]);

  // The position is reported by `CourierLiveProvider` while the server holds the courier `busy`
  // (FEAT-033-Q29), whichever screen is open.

  function arrive(where: 'restaurant' | 'customer') {
    if (!delivery) return;
    setError(null);
    setArrivals(rememberArrival(delivery.id, where));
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
    try {
      await api.courier.deliveries.deliver(delivery.id, code, newIdempotencyKey());
      // FEAT-026: back to the tabs left open below (the Accueil), or to them when opened directly.
      router.dismissTo('/home');
    } catch (err) {
      // R4: only a refused code says « Code invalide » (too many, no network: their own words).
      setError(deliverErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  /** FEAT-018 — the customer's ≤ 10 s voice note (« portail bleu après la boutique »). */
  async function playVoiceNote() {
    if (!delivery) return;
    setNoteMsg(null);
    if (Platform.OS !== 'web') {
      setNoteMsg('La note vocale s’écoute sur la version web de l’application.');
      return;
    }
    setNoteBusy(true);
    try {
      const note = await api.courier.deliveries.getVoiceNote(delivery.id);
      if (!note) {
        setNoteMsg('Le client a retiré sa note vocale.');
        return;
      }
      const AudioCtor = (globalThis as { Audio?: new (src: string) => { play(): Promise<void> } })
        .Audio;
      if (!AudioCtor) {
        setNoteMsg('Lecture audio indisponible sur cet appareil.');
        return;
      }
      await new AudioCtor(`data:${note.mime};base64,${note.dataBase64}`).play();
    } catch {
      setNoteMsg('Impossible de lire la note vocale — réessayez.');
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
      <View style={styles.stack}>
        <StepBar view={view} />

        {/* A new stop starts on the framed view (R5): the scale chosen for the last one does not follow. */}
        {points.length > 0 ? <DeliveryMap key={view.stop.kind} points={points} /> : null}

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

        {error ? (
          <View style={styles.errorBox} accessibilityRole="alert" aria-live="assertive">
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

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
      </View>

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
  stack: { gap: tokens.space['4'] },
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
