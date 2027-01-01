import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Circle, Svg } from 'react-native-svg';
import type { DeliveryOffer } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import { api } from '../lib/api';
import { useCourierLive } from '../lib/courier-live';
import { newIdempotencyKey } from '../lib/idempotency';
import { pageLayout } from '../lib/layout';
import { useLastPosition } from '../lib/location';
import { listenForSoundGesture, playOfferAlert } from '../lib/offer-alert';
import {
  EXPIRED_READ_EVERY_MS,
  EXPIRED_READS,
  OFFER_TEXT,
  offerFailure,
  offerView,
  offerWaiting,
  type OfferView,
} from '../lib/offer';
import { RING_START, ringStep } from '../lib/ring';
import { BigButton } from './BigButton';
import { Icon } from './Icon';
import { Columns, PageContext } from './Page';

/** How long « Offre expirée » stays on screen before the offer gives the screen back. */
const EXPIRED_SHOWN_MS = 3_000;
/** How long the words of a refused answer stay. */
const FAILURE_SHOWN_MS = 5_000;

type Answer = 'accept' | 'refuse';

/**
 * FEAT-033 (SPEC-033-02, SPEC-033-03): the offer, over every screen of the app (FEAT-033-Q25) —
 * it rings and vibrates every 4 s while it waits, and answers « Accepter » / « Refuser ». Mounted
 * once by `app/(app)/_layout.tsx`, beside the screens. FEAT-052 (SPEC-052-05 R3): with enough room,
 * the time and the fee at the left, the places and the answers at the right.
 */
export function OfferLayer() {
  const { offer, now, reload } = useCourierLive();
  const router = useRouter();
  const position = useLastPosition();
  const [answering, setAnswering] = useState<Answer | null>(null);
  /** R4: the offer an answer failed for, and when (a new object each time: its timer restarts). */
  const [failure, setFailure] = useState<{ readonly offerId: string; readonly at: number } | null>(
    null,
  );
  /** SPEC-033-03 R2: an offer answered never shows or rings again, even if a late read brings it back. */
  const answered = useRef(new Set<string>());
  const ring = useRef(RING_START);

  // SPEC-033-03 R4: in a browser, the first click or key lets the chime play.
  useEffect(() => listenForSoundGesture(), []);

  const live = offer && !answered.current.has(offer.id) ? offer : null;
  const liveId = live?.id ?? null;

  // SPEC-033-03 R1-R3: every second while an offer waits — silent from the tap on an answer.
  const waitingId = live && answering === null && offerWaiting(live, now) ? live.id : null;
  useEffect(() => {
    const step = ringStep(ring.current, { waitingOfferId: waitingId, now });
    ring.current = step.next;
    if (step.ring) playOfferAlert();
  }, [waitingId, now]);

  // SPEC-033-02 R5, FEAT-033-Q29: at 0, « Offre expirée », and the state is read again — every 4 s,
  // a bounded number of times, while the server still lists the offer (its sweep closes it within
  // 10 s, and only then gives the courier back to dispatch).
  const expiredId = offer && !offerWaiting(offer, now) ? offer.id : null;
  useEffect(() => {
    if (!expiredId) return;
    void reload();
    let reads = 1;
    const again = setInterval(() => {
      if (reads >= EXPIRED_READS) {
        clearInterval(again);
        return;
      }
      reads += 1;
      void reload();
    }, EXPIRED_READ_EVERY_MS);
    return () => clearInterval(again);
  }, [expiredId, reload]);

  useEffect(() => {
    if (!failure) return;
    const hide = setTimeout(() => setFailure(null), FAILURE_SHOWN_MS);
    return () => clearTimeout(hide);
  }, [failure]);

  // A new offer starts without the words of the last one's failure.
  useEffect(() => {
    setFailure((last) => (last && liveId !== null && liveId !== last.offerId ? null : last));
  }, [liveId]);

  async function respond(offerShown: DeliveryOffer, answer: Answer) {
    setAnswering(answer);
    setFailure(null);
    try {
      const action = answer === 'accept' ? api.courier.offers.accept : api.courier.offers.reject;
      await action(offerShown.deliveryId, newIdempotencyKey());
      answered.current.add(offerShown.id);
      await reload();
      if (answer === 'accept') router.push('/delivery');
    } catch {
      // R4: read again — the offer is gone (taken, withdrawn, expired) or still there to retry.
      await reload();
      setFailure({ offerId: offerShown.id, at: Date.now() });
    } finally {
      setAnswering(null);
    }
  }

  const shown =
    live !== null && new Date(live.expiresAt).getTime() + EXPIRED_SHOWN_MS > now ? live : null;
  const failed = failure ? offerFailure(failure.offerId, offer, now) : null;

  return (
    <>
      {failed?.gone && !shown ? (
        <View style={styles.notice} accessibilityRole="alert" aria-live="assertive">
          <Text style={styles.noticeText}>{failed.text}</Text>
        </View>
      ) : null}
      {shown ? (
        <OfferScreen
          view={offerView(shown, now, position)}
          answering={answering}
          notice={failed && !failed.gone && failure?.offerId === shown.id ? failed.text : null}
          onAccept={() => void respond(shown, 'accept')}
          onRefuse={() => void respond(shown, 'refuse')}
        />
      ) : null}
    </>
  );
}

function OfferScreen({
  view,
  answering,
  notice,
  onAccept,
  onRefuse,
}: {
  view: OfferView;
  answering: Answer | null;
  notice: string | null;
  onAccept: () => void;
  onRefuse: () => void;
}) {
  const insets = useSafeAreaInsets();
  const page = pageLayout(useWindowDimensions().width);
  const tone = view.urgent || view.expired ? tokens.color.state.danger : tokens.color.text.primary;
  return (
    <Modal
      visible
      animationType="slide"
      // An offer is answered, never put aside: the Android back button does nothing.
      onRequestClose={() => undefined}
      aria-label={OFFER_TEXT.title}
    >
      <ScrollView
        style={styles.page}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
          { paddingHorizontal: page.gutter },
          page.split && styles.middle,
        ]}
      >
        <PageContext.Provider value={page}>
          <View style={[styles.column, page.split && styles.columnWide]}>
            <Text accessibilityRole="header" style={styles.title}>
              {OFFER_TEXT.title}
            </Text>

            <Columns
              weights={[1, 1]}
              main={
                <>
                  <View style={styles.timer}>
                    <TimeRing
                      fraction={view.fraction}
                      color={view.urgent ? tone : tokens.color.brand.primary}
                    />
                    <View style={styles.timerText} accessible accessibilityLabel={view.timeWords}>
                      <Text style={[styles.countdown, { color: tone }]}>{view.countdown}</Text>
                    </View>
                  </View>
                  {/* Said once, by the countdown's own name above. */}
                  <Text
                    style={[styles.timeWords, { color: tone }]}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    aria-hidden
                  >
                    {view.timeWords}
                  </Text>

                  <View style={styles.feeCard} accessible accessibilityLabel={`Gain : ${view.fee}`}>
                    <Text style={styles.feeLabel}>Gain de la course</Text>
                    <Text style={styles.fee}>{view.fee}</Text>
                  </View>
                </>
              }
              side={
                <>
                  <View style={styles.card}>
                    <Place
                      icon="store"
                      title={view.restaurant}
                      detail={view.restaurantAddress}
                      distance={view.toRestaurant}
                    />
                    <View style={styles.divider} />
                    <Place
                      icon="map-pin"
                      label={OFFER_TEXT.deliverTo}
                      title={view.dropoff}
                      distance={view.restaurantToCustomer}
                    />
                  </View>

                  {view.newCustomer ? (
                    <View style={styles.warning}>
                      <Icon name="phone-call" size={20} color={tokens.color.state.warning} />
                      <Text style={styles.warningText}>{view.newCustomer}</Text>
                    </View>
                  ) : null}

                  <View style={styles.actions}>
                    {view.expired ? (
                      <Text style={[styles.expired, { color: tone }]}>{OFFER_TEXT.expired}</Text>
                    ) : (
                      <BigButton
                        label={OFFER_TEXT.accept}
                        onPress={onAccept}
                        loading={answering === 'accept'}
                        disabled={answering !== null}
                      />
                    )}
                    <BigButton
                      label={OFFER_TEXT.refuse}
                      variant="secondary"
                      onPress={onRefuse}
                      loading={answering === 'refuse'}
                      disabled={answering !== null || view.expired}
                    />
                    {notice ? (
                      <Text style={styles.failure} accessibilityRole="alert" aria-live="assertive">
                        {notice}
                      </Text>
                    ) : null}
                  </View>
                </>
              }
            />
          </View>
        </PageContext.Provider>
      </ScrollView>
    </Modal>
  );
}

function Place({
  icon,
  label,
  title,
  detail,
  distance,
}: {
  icon: IconName;
  label?: string;
  title: string;
  detail?: string;
  distance: string | null;
}) {
  return (
    <View style={styles.place}>
      <View style={styles.placeIcon}>
        <Icon name={icon} size={20} color={tokens.color.text.primary} />
      </View>
      <View style={styles.placeText}>
        {label ? <Text style={styles.placeLabel}>{label}</Text> : null}
        <Text style={styles.placeTitle}>{title}</Text>
        {detail ? <Text style={styles.placeDetail}>{detail}</Text> : null}
        {distance ? <Text style={styles.distance}>{distance}</Text> : null}
      </View>
    </View>
  );
}

const RING_SIZE = 148;
const RING_STROKE = 10;

/** The time left as a ring that empties (R5) — decoration: the words say it too. */
function TimeRing({ fraction, color }: { fraction: number; color: string }) {
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <Svg
      width={RING_SIZE}
      height={RING_SIZE}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={radius}
        stroke={tokens.color.bg.surfaceAlt}
        strokeWidth={RING_STROKE}
        fill="none"
      />
      <Circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={radius}
        stroke={color}
        strokeWidth={RING_STROKE}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${length} ${length}`}
        strokeDashoffset={length * (1 - fraction)}
        // starts at the top and empties clockwise
        transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.color.bg.canvas },
  content: { flexGrow: 1 },
  middle: { justifyContent: 'center' },
  column: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: tokens.space['3'],
  },
  columnWide: { maxWidth: 960, gap: tokens.space['6'] },
  title: {
    fontSize: tokens.type.size.h1,
    fontWeight: '800',
    color: tokens.color.text.primary,
    textAlign: 'center',
  },
  timer: {
    alignSelf: 'center',
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: { position: 'absolute', alignItems: 'center' },
  countdown: { fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  timeWords: {
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: -4,
  },
  feeCard: {
    alignItems: 'center',
    paddingVertical: tokens.space['3'],
    borderRadius: tokens.radius.lg,
    backgroundColor: tokens.color.brand.soft,
  },
  feeLabel: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  fee: {
    fontSize: 32,
    fontWeight: '800',
    color: tokens.color.text.primary,
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: tokens.color.bg.surface,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    borderRadius: tokens.radius.lg,
    padding: tokens.space['4'],
    gap: tokens.space['3'],
  },
  divider: { height: 1, backgroundColor: tokens.color.border.default },
  place: { flexDirection: 'row', gap: tokens.space['3'] },
  placeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.color.bg.surfaceAlt,
  },
  placeText: { flex: 1, minWidth: 0, gap: 2 },
  placeLabel: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  placeTitle: { fontSize: 18, fontWeight: '700', color: tokens.color.text.primary },
  placeDetail: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  distance: { fontSize: tokens.type.size.label, fontWeight: '600', color: tokens.color.text.brand },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space['2'],
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.state.warningBg,
  },
  warningText: {
    flex: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.state.warning,
  },
  actions: { gap: tokens.space['3'], marginTop: tokens.space['2'] },
  expired: {
    fontSize: tokens.type.size.h2,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: tokens.space['3'],
  },
  failure: {
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.state.danger,
    textAlign: 'center',
  },
  notice: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 16 : 56,
    left: tokens.space['4'],
    right: tokens.space['4'],
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.text.primary,
  },
  noticeText: {
    fontSize: tokens.type.size.body,
    fontWeight: '600',
    color: tokens.color.text.inverse,
    textAlign: 'center',
  },
});
