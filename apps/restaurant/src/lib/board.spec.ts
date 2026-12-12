import { describe, expect, it } from 'vitest';
import type { RestaurantOrderSummary } from '@djafat/sdk';
import {
  ageText,
  arrivedAt,
  boardColumns,
  cardAction,
  initialTab,
  minutesSince,
  newOrderIds,
  ordersCountLabel,
  prepTimer,
  refusalProblem,
  refusalReason,
  refusalTitle,
} from './board';

const NOW = Date.parse('2026-12-07T12:00:00Z');
const minutesAgo = (n: number) => new Date(NOW - n * 60_000).toISOString();

function order(id: string, status: string, placedMinutesAgo = 1): RestaurantOrderSummary {
  return {
    id,
    code: `DJF-${id.toUpperCase()}`,
    status,
    total: { minor: '4800', currency: 'XAF' },
    items: [{ name: 'Poulet braisé', quantity: 2, options: ['Demi'] }],
    createdAt: minutesAgo(placedMinutesAgo),
    placedAt: minutesAgo(placedMinutesAgo),
  };
}

const BOARD = [
  order('a', 'placed'),
  order('b', 'placed'),
  order('c', 'confirmed'),
  order('d', 'preparing'),
  order('e', 'confirmed'),
  order('f', 'ready'),
  order('g', 'ready'),
];

describe('SPEC-032-01 — le tableau des commandes', () => {
  it('SPEC-032-01-SC01 — quatre étapes et leurs nombres : 2 nouvelles, 3 en préparation, 2 prêtes, 0 en livraison', () => {
    const columns = boardColumns(BOARD);
    expect(columns.map((c) => [c.title, c.orders.length])).toEqual([
      ['Nouvelles', 2],
      ['En préparation', 3],
      ['Prêtes', 2],
      ['En livraison', 0],
    ]);
    expect(initialTab(BOARD)).toBe('new');
    expect(newOrderIds(BOARD)).toEqual(['a', 'b']);
    expect(ordersCountLabel(1)).toBe('1 commande');
    expect(ordersCountLabel(3)).toBe('3 commandes');
  });

  it('SPEC-032-01-SC01 — dans une étape, l’ordre de l’API (la plus ancienne d’abord) est gardé', () => {
    const columns = boardColumns([order('x', 'ready', 30), order('y', 'ready', 5)]);
    expect(columns[2]?.orders.map((o) => o.id)).toEqual(['x', 'y']);
  });

  it('SPEC-032-01-SC02 — sans nouvelle mais une en préparation : « En préparation » ; aucune commande : « Nouvelles »', () => {
    expect(initialTab([order('c', 'confirmed')])).toBe('prep');
    expect(initialTab([order('f', 'ready')])).toBe('new');
    expect(initialTab([])).toBe('new');
  });

  it('SPEC-032-01-SC05 — l’action de chaque étape : « Accepter » et « Refuser », « Marquer prête », « En attente du livreur », « Chez le livreur »', () => {
    expect(cardAction('placed')).toEqual({ kind: 'answer', accept: 'Accepter', refuse: 'Refuser' });
    expect(cardAction('confirmed')).toEqual({ kind: 'ready', label: 'Marquer prête' });
    expect(cardAction('preparing')).toEqual({ kind: 'ready', label: 'Marquer prête' });
    expect(cardAction('ready')).toEqual({ kind: 'wait', text: 'En attente du livreur' });
    for (const status of ['courier_assigned', 'picked_up', 'on_the_way']) {
      expect(cardAction(status)).toEqual({ kind: 'wait', text: 'Chez le livreur' });
    }
    expect(cardAction('delivered')).toBeNull();
  });

  it('SPEC-032-01-SC06 — 25 min de préparation : 9 normal, 20 et 25 orange, 26 rouge « En retard de 1 min » ; 0 min : « 7 min » sans couleur', () => {
    expect(prepTimer(9, 25)).toEqual({ text: '9 / 25 min', level: 'ok', lateText: null });
    expect(prepTimer(19, 25).level).toBe('ok');
    expect(prepTimer(20, 25)).toEqual({ text: '20 / 25 min', level: 'soon', lateText: null });
    expect(prepTimer(25, 25)).toEqual({ text: '25 / 25 min', level: 'soon', lateText: null });
    expect(prepTimer(26, 25)).toEqual({
      text: '26 / 25 min',
      level: 'late',
      lateText: 'En retard de 1 min',
    });
    expect(prepTimer(7, 0)).toEqual({ text: '7 min', level: 'none', lateText: null });
    expect(prepTimer(7, null)).toEqual({ text: '7 min', level: 'none', lateText: null });
  });

  it('SPEC-032-01-SC06 — les minutes comptent depuis l’arrivée (`placedAt`, sinon `createdAt`) ; une heure future compte 0', () => {
    expect(minutesSince(minutesAgo(26.9), NOW)).toBe(26);
    expect(minutesSince(new Date(NOW + 120_000).toISOString(), NOW)).toBe(0);
    expect(arrivedAt({ placedAt: null, createdAt: minutesAgo(4) })).toBe(minutesAgo(4));
    expect(arrivedAt({ placedAt: minutesAgo(3), createdAt: minutesAgo(4) })).toBe(minutesAgo(3));
  });

  it('SPEC-032-01-SC07 — une commande nouvelle : « À l’instant », puis « Il y a 3 min »', () => {
    expect(ageText(minutesSince(new Date(NOW - 20_000).toISOString(), NOW))).toBe('À l’instant');
    expect(ageText(3)).toBe('Il y a 3 min');
  });
});

describe('SPEC-032-03 — le refus', () => {
  it('SPEC-032-03-SC01 — une raison prédéfinie part telle qu’écrite', () => {
    expect(refusalReason({ choice: 'Trop de commandes', other: '' })).toBe('Trop de commandes');
    expect(refusalReason({ choice: 'Plat épuisé', other: 'ignoré' })).toBe('Plat épuisé');
  });

  it('SPEC-032-03-SC02 — sans raison : « Choisissez une raison. », rien ne part', () => {
    expect(refusalProblem('choice', { choice: null, other: '' })).toBe('Choisissez une raison.');
    expect(refusalReason({ choice: null, other: '' })).toBeNull();
  });

  it('SPEC-032-03-SC03 — « Autre » vide ou fait d’espaces : « Précisez la raison. », rien ne part ; plus de 500 caractères : « 500 caractères au plus. »', () => {
    expect(refusalProblem('other', { choice: 'Autre', other: '   ' })).toBe('Précisez la raison.');
    expect(refusalReason({ choice: 'Autre', other: '' })).toBeNull();
    expect(refusalProblem('other', { choice: 'Autre', other: 'x'.repeat(501) })).toBe(
      '500 caractères au plus.',
    );
    expect(refusalProblem('other', { choice: 'Fermeture bientôt', other: '' })).toBeNull();
  });

  it('SPEC-032-03-SC04 — « Autre » avec un texte : le texte part sans ses espaces autour', () => {
    expect(
      refusalReason({ choice: 'Autre', other: '  Plus de gaz pour la cuisson ce soir  ' }),
    ).toBe('Plus de gaz pour la cuisson ce soir');
  });
});

describe('SPEC-032-03 — le titre de la fenêtre de refus', () => {
  it('SPEC-032-03 R1 — « Refuser la commande DJF-… ? » : le numéro ne se coupe pas à son tiret, le « ? » reste sur sa ligne', () => {
    const title = refusalTitle('DJF-1C58B05548');
    expect(title).toBe('Refuser la commande DJF\u20111C58B05548\u202f?');
    expect(title.replace(/\u2011/g, '-').replace(/\u202f/g, ' ')).toBe(
      'Refuser la commande DJF-1C58B05548 ?',
    );
  });
});
