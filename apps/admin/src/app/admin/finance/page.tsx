'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiClientError, type FinanceBalances, type Settlement } from '@djafat/sdk';
import { Heading, Icon, Text, Stack, ErrorState, Skeleton, Alert, cx } from '@djafat/ui';
import { Button, Tabs, DataTable } from '@/components/ui-client';
import { PhonesTab } from '@/components/PhonesTab';
import { ReceiptsTab } from '@/components/ReceiptsTab';
import { SettlementForm } from '@/components/SettlementForm';
import { api } from '@/lib/api';
import { clearSession } from '@/lib/auth-storage';
import { formatMoney } from '@/lib/format';
import { LEDGER_ACCOUNT, PAYMENT_PROVIDER, SETTLEMENT_STATUS, wordsOf } from '@/lib/labels';
import {
  expectedWords,
  settlementPeriod,
  settlementRecorded,
  waitingFromOperators,
} from '@/lib/settlements';
import { financeTabFromSearch, silentCount, type FinanceTabId } from '@/lib/sms-gateways';
import styles from './page.module.css';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * The balances, from `LedgerReadService` (Bloc 9, docs/30 §finance-admin-ux), and the operators'
 * statements, which can be recorded here (FEAT-051, F-35). The couriers are paid on their own page
 * (FEAT-014); the restaurants cannot be paid from the console yet (B-33), and the page says so
 * instead of showing a button that does nothing.
 */
function BalancesPanel() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>('loading');
  const [balances, setBalances] = useState<FinanceBalances | null>(null);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  // FEAT-051 (SPEC-051-08): « Saisir un relevé », and what is said once it is recorded.
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState<ReturnType<typeof settlementRecorded> | null>(null);

  const load = useCallback(async () => {
    // Read again after a statement: what is shown stays until the new figures come.
    setState((s) => (s === 'ready' ? s : 'loading'));
    try {
      const [bal, settle] = await Promise.all([
        api.admin.finance.balances(),
        api.admin.finance.settlements(),
      ]);
      setBalances(bal);
      setSettlements([...settle]);
      setState('ready');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        clearSession();
        router.replace('/login');
        return;
      }
      setState('error');
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state === 'loading') {
    return (
      <Stack gap="md" aria-busy="true" aria-label="Chargement des finances">
        <Skeleton width={200} height={28} />
        <Skeleton height={160} radius="8px" />
      </Stack>
    );
  }

  if (state === 'error' || !balances) {
    return (
      <ErrorState
        title="Impossible de charger les données financières"
        action={<Button onClick={() => void load()}>Réessayer</Button>}
      />
    );
  }

  return (
    <Stack gap="lg">
      <div className={cx(styles['section'])}>
        <Text weight="bold">Soldes restaurants (total)</Text>
        {balances.restaurantTotals.length === 0 ? (
          <Text size="small" tone="secondary">
            Aucune donnée.
          </Text>
        ) : (
          <DataTable
            keyFor={(r) => r.currency}
            rows={balances.restaurantTotals}
            columns={[
              { header: 'Devise', render: (r) => r.currency },
              { header: 'En attente', render: (r) => formatMoney(r.totalPending) },
              { header: 'Disponible', render: (r) => formatMoney(r.totalAvailable) },
            ]}
          />
        )}
      </div>

      <div className={cx(styles['section'])}>
        <Text weight="bold">Soldes livreurs (total)</Text>
        {balances.courierTotals.length === 0 ? (
          <Text size="small" tone="secondary">
            Aucune donnée.
          </Text>
        ) : (
          <DataTable
            keyFor={(r) => r.currency}
            rows={balances.courierTotals}
            columns={[
              { header: 'Devise', render: (r) => r.currency },
              { header: 'En attente', render: (r) => formatMoney(r.totalPending) },
              { header: 'Disponible', render: (r) => formatMoney(r.totalAvailable) },
            ]}
          />
        )}
      </div>

      <div className={cx(styles['section'])}>
        <Text weight="bold">Comptes DJAFAT</Text>
        {balances.globalAccounts.length === 0 ? (
          <Text size="small" tone="secondary">
            Aucune donnée.
          </Text>
        ) : (
          <DataTable
            keyFor={(a) => a.code}
            rows={balances.globalAccounts}
            columns={[
              {
                header: 'Compte',
                render: (a) => (
                  <span className={cx(styles['account'])}>
                    <span>{wordsOf(LEDGER_ACCOUNT, a.code)}</span>
                    {a.code in LEDGER_ACCOUNT ? (
                      <code className={cx(styles['code'])}>{a.code}</code>
                    ) : null}
                  </span>
                ),
              },
              { header: 'Devise', render: (a) => a.currency },
              { header: 'Solde', render: (a) => formatMoney(a.balance) },
            ]}
          />
        )}
      </div>

      <div className={cx(styles['section'])}>
        <div className={cx(styles['top'])}>
          <div>
            <Text weight="bold">Règlements des opérateurs</Text>
            <Text size="small" tone="secondary">
              Ce que chaque opérateur dit avoir versé à DJAFAT, relevé par relevé.
            </Text>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setRecorded(null);
              setRecording(true);
            }}
          >
            <Icon name="plus" size={20} /> Saisir un relevé
          </Button>
        </div>
        <div aria-live="polite">
          {recorded && <Alert tone={recorded.tone}>{recorded.text}</Alert>}
        </div>
        {settlements.length === 0 ? (
          <Text size="small" tone="secondary">
            Aucun relevé enregistré.
          </Text>
        ) : (
          <DataTable
            keyFor={(s) => s.id}
            rows={settlements}
            columns={[
              {
                header: 'Opérateur',
                render: (s) => wordsOf(PAYMENT_PROVIDER, s.providerCode),
              },
              { header: 'Période', render: settlementPeriod },
              { header: 'Encaissé', render: (s) => formatMoney(s.gross) },
              { header: 'Frais', render: (s) => formatMoney(s.fees) },
              { header: 'Net', render: (s) => formatMoney(s.net) },
              {
                header: 'Statut',
                render: (s) => {
                  const expected = expectedWords(s);
                  const status = wordsOf(SETTLEMENT_STATUS, s.status);
                  return expected ? `${status} (${expected})` : status;
                },
              },
            ]}
          />
        )}
      </div>

      <Alert tone="info" title="Payer les livreurs et les restaurants">
        Les livreurs se paient dans « Versements livreurs », ouvert aux administrateurs. Payer les
        restaurants n’est pas encore possible dans la console : « Soldes restaurants » dit ce que
        DJAFAT leur doit.
      </Alert>

      {recording && (
        <SettlementForm
          waiting={waitingFromOperators(balances)}
          onClose={() => setRecording(false)}
          onRecorded={(settlement) => {
            setRecording(false);
            setRecorded(settlementRecorded(settlement));
            void load();
          }}
        />
      )}
    </Stack>
  );
}

/**
 * FEAT-035 (SPEC-035-01 R1, R2) and FEAT-036 (SPEC-036-01 R1): the Finance page in three tabs —
 * « Soldes », the content it always had, open first; « Reçus mobile money »; « Téléphones SMS », the
 * merchant phones that forward the operators' SMS. A link opens a tab (`?onglet=telephones`, from the
 * Accueil). Same people as before (finance and admins, `admin-nav.ts`).
 */
export default function AdminFinancePage() {
  const [tab, setTab] = useState<FinanceTabId>('balances');
  // SPEC-036-03 R4 (v2): finance has no Accueil (« Tableau de bord » is for admins), so the silent
  // phones are counted on their tab, where finance lands; null while unread or unreadable.
  const [silent, setSilent] = useState<number | null>(null);
  useEffect(() => {
    setTab(financeTabFromSearch(window.location.search));
    api.admin.smsGateways.list().then(
      (phones) => setSilent(silentCount(phones)),
      () => setSilent(null),
    );
  }, []);
  const tabs = [
    { id: 'balances', label: 'Soldes' },
    { id: 'receipts', label: 'Reçus mobile money' },
    {
      id: 'phones',
      label: 'Téléphones SMS',
      ...(silent ? { count: silent, alert: true } : {}),
    },
  ];
  return (
    <Stack gap="lg">
      <Heading level={1}>Finance</Heading>
      <Tabs
        aria-label="Finance"
        items={tabs}
        countLabel={(n) => `${n} téléphone${n > 1 ? 's' : ''} silencieux`}
        activeId={tab}
        onChange={(id) => setTab(id === 'receipts' || id === 'phones' ? id : 'balances')}
      />
      <div role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'balances' ? (
          <BalancesPanel />
        ) : tab === 'receipts' ? (
          <ReceiptsTab />
        ) : (
          <PhonesTab />
        )}
      </div>
    </Stack>
  );
}
