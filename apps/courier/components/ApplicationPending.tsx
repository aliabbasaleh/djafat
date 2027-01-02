import { useEffect, useRef } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { TRACK_STATE_TEXT, type PendingView, type TrackState } from '@djafat/sdk';
import { tokens } from '@djafat/tokens';
import type { IconName } from '@djafat/tokens/icons';
import { useSupportLinks } from '../lib/use-contacts';
import { takeFocus } from '../lib/take-focus';
import { Badge } from './Badge';
import { BigButton } from './BigButton';
import { Icon } from './Icon';
import { usePage } from './Page';

const STAGE_ICON: Readonly<Record<TrackState, IconName>> = {
  done: 'check',
  current: 'hourglass',
  next: 'circle',
};
const DOT_COLOR: Readonly<Record<TrackState, string>> = {
  done: tokens.color.text.inverse,
  current: tokens.color.text.brand,
  next: tokens.color.text.muted,
};

/**
 * FEAT-052 (SPEC-052-04): what a courier sees while DJAFAT checks the file — thank you, « En attente
 * de validation », the three stages with the day it was sent, and how to reach DJAFAT. « Voir mon
 * dossier » opens the list, to read. It comes back at every sign-in until the decision; the same
 * page as the restaurant's console (`ApplicationPending` there).
 */
export function ApplicationPending({
  view,
  justSent,
  onSee,
}: {
  readonly view: PendingView;
  /** Just sent from this screen: the thanks take the focus, so that they are read out. */
  readonly justSent: boolean;
  readonly onSee: () => void;
}) {
  const { split } = usePage();
  const title = useRef<Text>(null);
  useEffect(() => {
    if (justSent) takeFocus(title.current);
  }, [justSent]);
  const { whatsapp } = useSupportLinks();
  return (
    <View style={[styles.card, split && styles.cardWide]}>
      <View style={styles.seal}>
        <Icon name="circle-check" color={tokens.color.state.success} size={24} />
      </View>
      <Text ref={title} style={styles.title} accessibilityRole="header">
        {view.title}
      </Text>
      <View style={styles.badge}>
        <Badge tone="warning" label={view.badge} icon="hourglass" />
      </View>

      <View
        style={[styles.track, split && styles.trackWide]}
        role="list"
        aria-label="Où en est votre demande"
      >
        {view.stages.map((stage, index) => {
          const last = index === view.stages.length - 1;
          return (
            <View
              key={stage.title}
              role="listitem"
              style={split ? styles.stageWide : [styles.stage, last && styles.stageLast]}
            >
              {last ? null : (
                <View
                  style={[
                    split ? styles.lineWide : styles.line,
                    stage.state === 'done' && styles.lineDone,
                  ]}
                />
              )}
              <View style={[styles.dot, DOT_STYLE[stage.state]]}>
                <Icon name={STAGE_ICON[stage.state]} size={20} color={DOT_COLOR[stage.state]} />
              </View>
              <View
                style={[styles.body, split && styles.bodyWide]}
                accessible
                accessibilityLabel={`${stage.title}, ${TRACK_STATE_TEXT[stage.state]} : ${stage.detail}`}
              >
                <Text
                  style={[
                    styles.stageTitle,
                    stage.state === 'next' && styles.stageNext,
                    split && styles.centered,
                  ]}
                >
                  {stage.title}
                </Text>
                <Text style={[styles.detail, split && styles.centered]}>{stage.detail}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.note}>{view.note}</Text>
      <View style={[styles.actions, split && styles.actionsWide]}>
        <View style={styles.action}>
          <BigButton label="Voir mon dossier" icon="file-text" onPress={onSee} />
        </View>
        {whatsapp ? (
          <View style={styles.action}>
            <BigButton
              label="Une question ? WhatsApp"
              icon="message-circle"
              variant="secondary"
              onPress={() => void Linking.openURL(whatsapp)}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 960,
    gap: tokens.space['4'],
    paddingVertical: tokens.space['6'],
    paddingHorizontal: tokens.space['4'],
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  cardWide: { padding: tokens.space['8'] },
  seal: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: tokens.color.state.successBg,
  },
  title: {
    fontSize: tokens.type.size.h1,
    fontWeight: '800',
    textAlign: 'center',
    color: tokens.color.text.primary,
  },
  badge: { alignItems: 'center' },
  track: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    marginVertical: tokens.space['2'],
  },
  trackWide: { flexDirection: 'row', maxWidth: '100%' },
  stage: {
    position: 'relative',
    flexDirection: 'row',
    gap: tokens.space['3'],
    paddingBottom: tokens.space['6'],
  },
  stageLast: { paddingBottom: 0 },
  stageWide: {
    position: 'relative',
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: tokens.space['2'],
    paddingHorizontal: tokens.space['2'],
  },
  // The line to the next stage.
  line: {
    position: 'absolute',
    top: 40,
    bottom: 0,
    left: 19,
    width: 2,
    backgroundColor: tokens.color.border.default,
  },
  lineWide: {
    position: 'absolute',
    top: 19,
    left: '50%',
    width: '100%',
    height: 2,
    backgroundColor: tokens.color.border.default,
  },
  lineDone: { backgroundColor: tokens.color.state.success },
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: tokens.color.border.default,
    backgroundColor: tokens.color.bg.surface,
  },
  dotDone: {
    borderColor: tokens.color.state.success,
    backgroundColor: tokens.color.state.success,
  },
  dotCurrent: {
    borderColor: tokens.color.brand.primary,
    backgroundColor: tokens.color.brand.soft,
  },
  body: { flex: 1, minWidth: 0, minHeight: 40, justifyContent: 'center', gap: 2 },
  bodyWide: { flex: 0, width: '100%' },
  stageTitle: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  stageNext: { color: tokens.color.text.secondary },
  detail: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  centered: { textAlign: 'center' },
  note: {
    fontSize: tokens.type.size.body,
    lineHeight: 24,
    textAlign: 'center',
    color: tokens.color.text.secondary,
  },
  actions: { alignSelf: 'stretch', gap: tokens.space['3'] },
  actionsWide: { flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: 640 },
  action: { flexGrow: 1, flexBasis: 'auto' },
});

const DOT_STYLE = {
  done: styles.dotDone,
  current: styles.dotCurrent,
  next: null,
} as const satisfies Record<TrackState, unknown>;
