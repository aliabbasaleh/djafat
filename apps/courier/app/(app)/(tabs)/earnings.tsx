import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '@djafat/tokens';
import type { CourierCashStatus, CourierEarnings, CourierPayout } from '@djafat/sdk';
import { ApiClientError } from '@djafat/sdk';
import { Columns } from '../../../components/Page';
import { Screen } from '../../../components/Screen';
import { BigButton } from '../../../components/BigButton';
import { Badge } from '../../../components/Badge';
import { CashCard } from '../../../components/CashCard';
import { MobileMoneyCard } from '../../../components/MobileMoneyCard';
import { IconText } from '../../../components/IconText';
import { StatTile } from '../../../components/StatTile';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/auth-context';
import { gainsCashCard } from '../../../lib/cash';
import { earningsView } from '../../../lib/earnings';
import { payoutErrorMessage } from '../../../lib/errors';
import { formatMoney } from '../../../lib/format';

type LoadState = 'loading' | 'ready' | 'error';

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

const PAYOUT_STATUS: Record<
  CourierPayout['status'],
  { label: string; tone: 'info' | 'success' | 'neutral' }
> = {
  requested: { label: 'En préparation', tone: 'info' },
  sent: { label: 'Envoyé', tone: 'success' },
  cancelled: { label: 'Annulé', tone: 'neutral' },
};

/**
 * "Mes gains" (FEAT-014, SPEC-014-01/02), Deliveroo-style: this week and
 * today, each delivered course with its fee (never an order amount), the
 * balance to receive (earnings minus cash still owed), "Retirer maintenant"
 * to Airtel Money, and the payouts already made.
 *
 * FEAT-026 (SPEC-026-04 R4): a tab now — no « Retour » — and the delivered
 * courses moved to the « Courses » tab, so they are not repeated here. Read
 * each time the tab opens, as when it was a screen of its own.
 *
 * FEAT-033 (SPEC-033-06 R1-R3): two tiles (today, this week), and the balance
 * line by line with what each amount means — the cash to hand over explained,
 * never a bare « − 30 000 FCFA ».
 *
 * FEAT-052 (SPEC-052-05 R3): with enough room, the balance at the left; the cash, the Mobile Money
 * number and the payouts beside it.
 */
export default function EarningsScreen() {
  const { signOut } = useAuth();
  const [state, setState] = useState<LoadState>('loading');
  const [earnings, setEarnings] = useState<CourierEarnings | null>(null);
  const [payouts, setPayouts] = useState<readonly CourierPayout[]>([]);
  // FEAT-035 (SPEC-035-04 R2, R3): read with the earnings; a failed reading shows no card.
  const [cash, setCash] = useState<CourierCashStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [e, p, c] = await Promise.all([
        api.courier.getEarnings(),
        api.courier.payouts.list(),
        api.courier.getCash().catch(() => null),
      ]);
      setEarnings(e);
      setPayouts(p);
      setCash(c);
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        await signOut();
        return;
      }
      setState('error');
    }
  }, [signOut]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function withdraw() {
    setBusy(true);
    setMessage(null);
    try {
      const p = await api.courier.payouts.request();
      setMessage(
        `Retrait de ${formatMoney(p.requested)} demandé : DJAFAT l'envoie sur votre Mobile Money.`,
      );
      await load();
    } catch (err) {
      // Plan F-52: the server's refusal, in French from its code.
      setMessage(payoutErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const view = earnings ? earningsView(earnings, payouts) : null;
  const cashCard = gainsCashCard(cash);

  return (
    <Screen tabbed>
      <View style={styles.header}>
        <Text style={styles.title}>Mes gains</Text>
      </View>

      {state === 'loading' && <Text style={styles.subtle}>Chargement…</Text>}
      {state === 'error' && (
        <>
          <Text style={styles.subtle}>Connexion au serveur impossible.</Text>
          <BigButton label="Réessayer" onPress={() => void load()} />
        </>
      )}

      {state === 'ready' && view && (
        <Columns
          main={
            <>
              <View style={styles.tiles}>
                {view.tiles.map((tile) => (
                  <StatTile
                    key={tile.label}
                    label={tile.label}
                    value={tile.amount}
                    sub={tile.note ? `${tile.count} · ${tile.note}` : tile.count}
                    a11y={tile.note ? `${tile.a11y}, ${tile.note}` : tile.a11y}
                  />
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle} accessibilityRole="header">
                  Mon solde
                </Text>
                {view.balance.map((line) => {
                  const total = line.label === 'À recevoir';
                  return (
                    <View key={line.label} style={[styles.line, total && styles.total]}>
                      <View style={styles.row}>
                        <Text style={total ? styles.labelStrong : styles.label}>{line.label}</Text>
                        <Text style={total ? styles.net : styles.value}>{line.amount}</Text>
                      </View>
                      <Text style={styles.explanation}>{line.explanation}</Text>
                    </View>
                  );
                })}
                {view.cashFirst ? (
                  <View style={styles.cashFirst}>
                    <IconText icon="hand-coins" color={tokens.color.state.warning} strong>
                      {view.cashFirst}
                    </IconText>
                  </View>
                ) : null}
                {view.withdrawal?.kind === 'pending' ? (
                  <Badge tone="info" icon="hourglass" label={view.withdrawal.text} />
                ) : null}
                {view.withdrawal?.kind === 'button' ? (
                  <>
                    <BigButton
                      label={view.withdrawal.label}
                      onPress={() => void withdraw()}
                      loading={busy}
                      disabled={!view.withdrawal.enabled}
                    />
                    <Text style={styles.note}>{view.withdrawal.note}</Text>
                  </>
                ) : null}
                {message && (
                  <Text style={styles.note} accessibilityLiveRegion="polite" aria-live="polite">
                    {message}
                  </Text>
                )}
              </View>
            </>
          }
          side={
            <>
              {cashCard ? <CashCard card={cashCard} /> : null}

              {/* FEAT-022 (SPEC-022-07 R6): where the earnings go, and a new number for DJAFAT. */}
              <MobileMoneyCard />

              {payouts.length > 0 && (
                <>
                  <Text style={styles.section}>Mes versements</Text>
                  {payouts.map((p) => (
                    <View key={p.id} style={styles.card}>
                      <View style={styles.row}>
                        <Text style={styles.labelStrong}>
                          {p.kind === 'weekly' ? 'Versement du lundi' : 'Retrait'} ·{' '}
                          {dayLabel(p.sentAt ?? p.requestedAt)}
                        </Text>
                        <Badge
                          tone={PAYOUT_STATUS[p.status].tone}
                          label={PAYOUT_STATUS[p.status].label}
                        />
                      </View>
                      <Text style={styles.label}>
                        {p.received
                          ? `Reçu : ${formatMoney(p.received)}`
                          : `Montant : ${formatMoney(p.requested)}`}
                        {p.transactionRef ? ` · transaction ${p.transactionRef}` : ''}
                      </Text>
                    </View>
                  ))}
                </>
              )}
            </>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: tokens.space['4'],
  },
  title: { fontSize: tokens.type.size.h1, fontWeight: '700', color: tokens.color.text.primary },
  subtle: { fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  tiles: { flexDirection: 'row', gap: tokens.space['3'] },
  cardTitle: { fontSize: 18, fontWeight: '700', color: tokens.color.text.primary },
  line: { gap: 2 },
  explanation: { fontSize: tokens.type.size.label, color: tokens.color.text.muted },
  cashFirst: {
    padding: tokens.space['3'],
    borderRadius: tokens.radius.md,
    backgroundColor: tokens.color.state.warningBg,
  },
  card: {
    backgroundColor: tokens.color.bg.surface,
    borderRadius: tokens.radius.lg,
    padding: tokens.space['5'],
    gap: tokens.space['2'],
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: tokens.space['2'],
  },
  total: {
    borderTopWidth: 1,
    borderTopColor: tokens.color.border.default,
    paddingTop: tokens.space['2'],
  },
  label: { flexShrink: 1, fontSize: tokens.type.size.body, color: tokens.color.text.secondary },
  labelStrong: {
    flexShrink: 1,
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
  },
  value: {
    fontSize: tokens.type.size.body,
    fontWeight: '700',
    color: tokens.color.text.primary,
    fontVariant: ['tabular-nums'],
  },
  net: {
    fontSize: tokens.type.size.h2,
    fontWeight: '800',
    color: tokens.color.text.brand,
    fontVariant: ['tabular-nums'],
  },
  note: { fontSize: tokens.type.size.label, color: tokens.color.text.secondary },
  section: {
    fontSize: tokens.type.size.h2,
    fontWeight: '700',
    color: tokens.color.text.primary,
    marginTop: tokens.space['2'],
  },
});
