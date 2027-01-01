import { describe, expect, it } from 'vitest';
import type { RestaurantOrderSummary } from '@djafat/sdk';
import {
  NEWS_KEPT_MS,
  NO_NEWS,
  cancelledWords,
  goneOrders,
  markRead,
  markSeen,
  newsAge,
  newsTitle,
  parseNews,
  readBoard,
  unseenCancelled,
} from './order-news';

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-04, F-21, audit FE-21).

const T0 = Date.parse('2027-01-01T12:00:00Z');
const order = (id: string, status: string): RestaurantOrderSummary =>
  ({
    id,
    code: `DJF-${id}`,
    status,
    items: [
      { name: 'Poulet braisé', quantity: 2, options: [] },
      { name: 'Frites', quantity: 1, options: [] },
    ],
  }) as unknown as RestaurantOrderSummary;
const none = new Set<string>();

describe('SPEC-051-04 — ce que les autres font des commandes du restaurant', () => {
  it('SPEC-051-04-SC01 — une commande acceptée puis annulée : dite, avec ses plats et l’étape quittée', () => {
    const before = readBoard(NO_NEWS, [order('1', 'preparing'), order('2', 'placed')], none, T0);
    expect(before.news).toEqual([]); // the first reading compares with nothing
    expect(goneOrders(before, [order('2', 'placed')])).toEqual(['1']);

    const after = readBoard(before, [order('2', 'placed')], new Set(['1']), T0 + 60_000);
    expect(unseenCancelled(after)).toHaveLength(1);
    expect(cancelledWords(unseenCancelled(after))).toEqual({
      title: 'Commande DJF-1 annulée',
      detail: '2 × Poulet braisé, 1 × Frites — Arrêtez la préparation.',
    });
    // read again, or « Vu »: it does not come back
    const again = readBoard(after, [order('2', 'placed')], new Set(['1']), T0 + 80_000);
    expect(unseenCancelled(again)).toHaveLength(1);
    expect(unseenCancelled(markSeen(again))).toEqual([]);
  });

  it('SPEC-051-04-SC02 — livrée, ou refusée par le restaurant : elle part du tableau sans annulation', () => {
    const before = readBoard(NO_NEWS, [order('1', 'on_the_way'), order('2', 'placed')], none, T0);
    const after = readBoard(before, [], none, T0 + 60_000);
    expect(after.news).toEqual([]);
    expect(after.board).toEqual([]);
  });

  it('SPEC-051-04-SC03 — les annulées illisibles : la commande partie est cherchée à la lecture suivante', () => {
    const before = readBoard(NO_NEWS, [order('1', 'ready')], none, T0);
    const cut = readBoard(before, [], null, T0 + 20_000);
    expect(cut.news).toEqual([]);
    expect(goneOrders(cut, [])).toEqual(['1']);
    const back = readBoard(cut, [], new Set(['1']), T0 + 40_000);
    expect(unseenCancelled(back)[0]).toMatchObject({ code: 'DJF-1', from: 'ready' });
  });

  it('SPEC-051-04-SC04 — la cloche : livreur trouvé, commande partie, la plus récente d’abord ; lues, puis oubliées après un jour', () => {
    let memory = readBoard(NO_NEWS, [order('1', 'ready')], none, T0);
    memory = readBoard(memory, [order('1', 'courier_assigned')], none, T0 + 60_000);
    memory = readBoard(memory, [order('1', 'on_the_way')], none, T0 + 120_000);
    expect(memory.news.map(newsTitle)).toEqual([
      'Commande DJF-1 : partie avec le livreur',
      'Commande DJF-1 : un livreur vient la chercher',
    ]);
    expect(unseenCancelled(memory)).toEqual([]);
    expect(markRead(memory).news.every((item) => item.read)).toBe(true);
    const nextDay = readBoard(memory, [order('1', 'on_the_way')], none, T0 + NEWS_KEPT_MS + 90_000);
    expect(nextDay.news).toHaveLength(1);
  });

  it('SPEC-051-04-SC04 — plusieurs annulées : leur nombre et leurs numéros ; l’âge ; une mémoire illisible', () => {
    const before = readBoard(NO_NEWS, [order('1', 'confirmed'), order('2', 'ready')], none, T0);
    const after = readBoard(before, [], new Set(['1', '2']), T0);
    expect(cancelledWords(unseenCancelled(after))).toEqual({
      title: '2 commandes annulées',
      detail: 'DJF-1, DJF-2. Ne les préparez plus.',
    });
    expect(cancelledWords([])).toBeNull();
    expect(newsAge(T0, T0 + 30_000)).toBe('à l’instant');
    expect(newsAge(T0, T0 + 5 * 60_000)).toBe('il y a 5 min');
    expect(newsAge(T0, T0 + 125 * 60_000)).toBe('il y a 2 h');
    expect(parseNews(JSON.stringify(after))).toEqual(after);
    expect(parseNews('{"board":')).toEqual(NO_NEWS);
    expect(parseNews('{"board":[null],"news":[{"key":1}]}')).toEqual({ board: [], news: [] });
  });
});
