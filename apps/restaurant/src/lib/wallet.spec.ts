import { describe, expect, it } from 'vitest';
import { NO_BALANCE, balanceTiles, countDelivered, deliveredCounts, weekStartKey } from './wallet';

const TZ = 'Africa/Ndjamena';
/** N'Djamena is UTC+1, all year. */
const local = (isoLocal: string) => Date.parse(`${isoLocal}+01:00`);
const order = (isoLocal: string) => ({
  placedAt: new Date(local(isoLocal)).toISOString(),
  createdAt: new Date(local(isoLocal)).toISOString(),
});

/** Wednesday 9 December 2026, 10:00 in N'Djamena. */
const NOW = local('2026-12-09T10:00:00');

describe('SPEC-032-07 — le relevé', () => {
  it('SPEC-032-07-SC02 — mercredi 10:00 : mercredi 00:10, mardi 23:50, lundi 00:00, dimanche 23:59 → aujourd’hui 1, cette semaine 3', () => {
    expect(weekStartKey(NOW, TZ)).toBe('2026-12-07');
    const orders = [
      order('2026-12-09T00:10:00'),
      order('2026-12-08T23:50:00'),
      order('2026-12-07T00:00:00'),
      order('2026-12-06T23:59:00'),
    ];
    expect(deliveredCounts(orders, NOW, TZ)).toEqual({ today: 1, week: 3 });
  });

  it('SPEC-032-07-SC02 — une commande sans `placedAt` compte par `createdAt`', () => {
    const created = {
      placedAt: null,
      createdAt: new Date(local('2026-12-09T08:00:00')).toISOString(),
    };
    expect(deliveredCounts([created], NOW, TZ)).toEqual({ today: 1, week: 1 });
  });

  it('SPEC-032-07-SC03 — 250 commandes livrées, les 120 plus récentes de cette semaine : deux pages de 100 lues, pas trois', async () => {
    const all = [
      ...Array.from({ length: 120 }, () => order('2026-12-08T12:00:00')),
      ...Array.from({ length: 130 }, () => order('2026-12-01T12:00:00')),
    ];
    const asked: number[] = [];
    const result = await countDelivered(
      async (page, limit) => {
        asked.push(page);
        return { items: all.slice((page - 1) * limit, page * limit), total: all.length };
      },
      NOW,
      TZ,
    );
    expect(asked).toEqual([1, 2]);
    expect(result).toEqual({ today: 0, week: 120, pages: 2 });
  });

  it('SPEC-032-07-SC03 — tout tient dans une page : une seule lecture', async () => {
    const asked: number[] = [];
    const result = await countDelivered(
      async (page) => {
        asked.push(page);
        return { items: [order('2026-12-09T09:00:00')], total: 1 };
      },
      NOW,
      TZ,
    );
    expect(asked).toEqual([1]);
    expect(result).toEqual({ today: 1, week: 1, pages: 1 });
  });

  it('SPEC-032-07-SC01 — « Disponible » 18 400 FCFA et « En attente » 0 FCFA, chacun avec son explication, sans mot anglais', () => {
    const tiles = balanceTiles({
      currency: 'XAF',
      available: { minor: '18400', currency: 'XAF' },
      pending: { minor: '0', currency: 'XAF' },
    }).map((tile) => ({ ...tile, amount: tile.amount.replace(/[\u00a0\u202f]/g, ' ') }));
    expect(tiles).toEqual([
      {
        key: 'available',
        title: 'Disponible',
        amount: '18 400 FCFA',
        explain: 'Ce que DJAFAT peut vous verser aujourd’hui.',
      },
      {
        key: 'pending',
        title: 'En attente',
        amount: '0 FCFA',
        explain: 'Gagné sur des commandes livrées, pas encore réglé.',
      },
    ]);
    const shown = tiles.map((tile) => `${tile.title} ${tile.explain}`).join(' ');
    expect(shown).not.toMatch(/pending|available/i);
  });

  it('SPEC-032-07-SC04 — sans solde : « Aucun solde pour le moment » et son explication', () => {
    expect(NO_BALANCE).toEqual({
      title: 'Aucun solde pour le moment',
      message: 'Les soldes apparaissent après vos premières commandes livrées.',
    });
  });
});
