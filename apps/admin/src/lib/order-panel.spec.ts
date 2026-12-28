import { describe, expect, it } from 'vitest';
import type { AdminPayment, OrderDropoff, OrderHistoryEntry } from '@djafat/sdk';
import {
  addressLines,
  addressToCopy,
  historyView,
  paymentLine,
  recipientPhone,
} from './order-panel';

/** 15:00 in N'Djamena (UTC+1). */
const NOW = Date.parse('2026-12-27T14:00:00.000Z');
/** Intl's own spaces, read as plain ones. */
const plain = (value: string) => value.replace(/[\u00a0\u202f]/g, ' ');

const EMPTY: OrderDropoff = {
  label: null,
  city: null,
  quartier: null,
  street: null,
  landmark: null,
  instructions: null,
  recipientPhone: null,
  doorHint: null,
  geocodeStatus: 'pending',
};
const FULL: OrderDropoff = {
  label: 'Maison',
  city: 'N’Djamena',
  quartier: 'Moursal',
  street: 'Rue 3040',
  landmark: 'pharmacie du Rond-point',
  instructions: 'Appeler en arrivant',
  recipientPhone: '+23566000001',
  doorHint: 'portail bleu',
  geocodeStatus: 'ok',
};

describe('l’adresse — SPEC-050-02', () => {
  it('SPEC-050-02-SC01 — chaque ligne renseignée, dans l’ordre où on cherche une maison', () => {
    expect(addressLines(FULL)).toEqual([
      'Maison',
      'Moursal, N’Djamena',
      'Rue 3040',
      'Repère : pharmacie du Rond-point',
      'Porte : portail bleu',
      'Appeler en arrivant',
    ]);
    expect(recipientPhone(FULL)).toEqual({ words: '+235 66 00 00 01', href: 'tel:+23566000001' });
  });

  it('SPEC-050-02-SC02 — ce que le client a laissé vide ne paraît pas ; rien du tout, rien à copier', () => {
    expect(addressLines({ ...EMPTY, quartier: 'Moursal', street: '  ' })).toEqual(['Moursal']);
    expect(addressLines(EMPTY)).toEqual([]);
    expect(recipientPhone(EMPTY)).toBeNull();
    expect(addressToCopy(EMPTY)).toBeNull();
  });

  it('SPEC-050-02-SC03 — l’adresse copiée : les mêmes lignes et le numéro', () => {
    expect(addressToCopy({ ...EMPTY, quartier: 'Moursal', recipientPhone: '+23566000001' })).toBe(
      'Moursal\nTél. +235 66 00 00 01',
    );
  });
});

const payment = (over: Partial<AdminPayment>): AdminPayment => ({
  id: 'p1',
  orderId: 'o1',
  status: 'succeeded',
  providerCode: 'airtel_money',
  methodCode: 'airtel_money',
  amount: { minor: '6500', currency: 'XAF' },
  attemptNo: 1,
  createdAt: '2026-12-27T12:40:00.000Z',
  updatedAt: '2026-12-27T12:41:00.000Z',
  refunds: [],
  ...over,
});

describe('le paiement, à lire — SPEC-050-03', () => {
  it('SPEC-050-03-SC01 — comment, combien, l’état en mots, l’heure ; la référence seulement quand le serveur la donne', () => {
    const line = paymentLine(payment({ providerRef: 'MP261227.1341' }), NOW);
    expect({ ...line, amount: plain(line.amount) }).toEqual({
      id: 'p1',
      method: 'Airtel Money',
      amount: '6 500 FCFA',
      status: { words: 'Payé', tone: 'success' },
      time: '13:41',
      reference: 'MP261227.1341',
      refunds: [],
    });
    expect(paymentLine(payment({}), NOW).reference).toBeNull();
  });

  it('SPEC-050-03-SC02 — les espèces à venir : « À payer à la livraison » ; un mobile money pas encore reçu : « En attente »', () => {
    const cash = payment({ providerCode: 'cash', status: 'pending' });
    expect(paymentLine(cash, NOW).status.words).toBe('À payer à la livraison');
    expect(paymentLine(payment({ status: 'pending' }), NOW).status.words).toBe('En attente');
  });

  it('SPEC-050-03-SC03 — les remboursements déjà faits ou à envoyer', () => {
    const refund = (id: string, status: string) => ({
      id,
      status,
      amount: { minor: '2000', currency: 'XAF' },
      reason: 'Plat manquant',
      createdAt: '2026-12-27T13:10:00.000Z',
    });
    const line = paymentLine(
      payment({
        status: 'partially_refunded',
        refunds: [refund('r1', 'succeeded'), refund('r2', 'pending')],
      } as Partial<AdminPayment>),
      NOW,
    );
    expect(line.status.words).toBe('Remboursé en partie');
    expect(line.refunds.map((r) => plain(r.words))).toEqual([
      'Remboursement de 2 000 FCFA : Envoyé · 14:10',
      'Remboursement de 2 000 FCFA : À envoyer · 14:10',
    ]);
  });
});

const entry = (
  fromStatus: string | null,
  toStatus: string,
  minute: number,
  actorRole: string | null = null,
  reason: string | null = null,
) =>
  ({
    fromStatus,
    toStatus,
    actorRole,
    reason,
    at: `2026-12-27T12:${String(minute).padStart(2, '0')}:00.000Z`,
  }) as OrderHistoryEntry;

describe('l’historique — SPEC-050-04', () => {
  const usual = [
    entry(null, 'awaiting_payment', 40, null, 'order_created'),
    entry('awaiting_payment', 'placed', 41, null, 'payment.succeeded:9d3f'),
    entry('placed', 'confirmed', 44, 'restaurant_owner'),
    entry('confirmed', 'preparing', 45, 'restaurant_owner'),
    entry('preparing', 'ready', 52, 'restaurant_staff'),
    entry('ready', 'courier_assigned', 55, 'system', 'delivery.accepted'),
  ];

  it('SPEC-050-04-SC01 — chaque étape avec son heure et qui l’a faite ; jamais un code du serveur', () => {
    const { lines, last } = historyView(usual, NOW);
    expect(lines).toEqual([
      { time: '13:40', words: 'Créée', detail: null },
      { time: '13:41', words: 'Passée', detail: 'paiement reçu' },
      { time: '13:44', words: 'Acceptée', detail: 'restaurant' },
      { time: '13:45', words: 'En préparation', detail: 'restaurant' },
      { time: '13:52', words: 'Prête', detail: 'restaurant' },
      { time: '13:55', words: 'Livreur trouvé', detail: null },
    ]);
    expect(last).toEqual(lines.at(-1));
  });

  it('SPEC-050-04-SC02 — un événement (même état des deux côtés) est dit par sa raison ; il n’est jamais la dernière étape', () => {
    const { lines, last } = historyView(
      [
        ...usual,
        entry('on_the_way', 'on_the_way', 58, 'customer', 'payment.door_claimed:77'),
        entry('on_the_way', 'on_the_way', 59, null, 'autre.code_inconnu'),
      ],
      NOW,
    );
    expect(lines.slice(-2)).toEqual([
      { time: '13:58', words: 'Transfert déclaré à la porte', detail: 'client' },
      { time: '13:59', words: 'Événement', detail: null },
    ]);
    expect(last?.words).toBe('Livreur trouvé');
  });

  it('SPEC-050-04-SC03 — la raison écrite par une personne, entre guillemets ; une raison du serveur, en mots ou rien', () => {
    const words = (reason: string | null) =>
      historyView([entry('ready', 'cancelled', 50, 'admin', reason)], NOW).lines[0]!.detail;
    expect(words('Client injoignable')).toBe('administrateur · « Client injoignable »');
    expect(words('rupture')).toBe('administrateur · « rupture »');
    expect(words('delivery.failed')).toBe('administrateur · livraison échouée');
    expect(words('customer_cancel')).toBe('administrateur');
    expect(words(null)).toBe('administrateur');
    expect(historyView([], NOW)).toEqual({ lines: [], last: null });
  });
});
