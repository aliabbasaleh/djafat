import { describe, expect, it } from 'vitest';
import { readAllPages, restaurantNames } from './paging';

// FEAT-034 — docs/features/FEAT-034-console-admin (SPEC-034-02 R4: every restaurant by its name).

const listOf = (count: number, size = 50) => {
  const asked: number[] = [];
  const read = async (page: number) => {
    asked.push(page);
    const start = (page - 1) * size;
    const items = Array.from({ length: Math.max(0, Math.min(size, count - start)) }, (_, i) => ({
      id: `r${start + i + 1}`,
      name: `Restaurant ${start + i + 1}`,
    }));
    return { items, total: count };
  };
  return { read, asked };
};

describe('SPEC-034-02 — les noms des restaurants, page par page', () => {
  it('SPEC-034-02-SC06 — 60 restaurants publiés : deux pages de 50, puis plus rien', async () => {
    const sixty = listOf(60);
    const all = await readAllPages(sixty.read);
    expect(all).toHaveLength(60);
    expect(all.at(-1)).toEqual({ id: 'r60', name: 'Restaurant 60' });
    expect(sixty.asked).toEqual([1, 2]);
    // exactly one full page: no second read
    const fifty = listOf(50);
    expect(await readAllPages(fifty.read)).toHaveLength(50);
    expect(fifty.asked).toEqual([1]);
    // an empty list, or a total that keeps growing: the reading stops
    const none = listOf(0);
    expect(await readAllPages(none.read)).toEqual([]);
    expect(none.asked).toEqual([1]);
    const growing = { asked: [] as number[] };
    await readAllPages(async (page) => {
      growing.asked.push(page);
      return { items: [{ id: `x${page}` }], total: 1_000_000 };
    }, 3);
    expect(growing.asked).toEqual([1, 2, 3]);
  });

  it('SPEC-034-02-SC06 — le support lit le catalogue public, un admin la liste admin ; triés par nom', async () => {
    const calls: string[] = [];
    const reader = (source: string, names: string[]) => async (page: number) => {
      calls.push(`${source}:${page}`);
      return {
        items: names.map((name, i) => ({ id: `${source}${i}`, name })),
        total: names.length,
      };
    };
    const read = {
      admin: reader('admin', ['Snack Rapide', 'Le Palace Fermé', 'Chez Fatimé']),
      catalogue: reader('catalogue', ['Pizza N’Djam', 'Éden Grill', 'Chez Fatimé']),
    };
    // support: never the admin list (its route refuses it)
    expect((await restaurantNames(false, read)).map((r) => r.name)).toEqual([
      'Chez Fatimé',
      'Éden Grill',
      'Pizza N’Djam',
    ]);
    expect(calls).toEqual(['catalogue:1']);
    // a full admin: the admin list, every state
    calls.length = 0;
    expect((await restaurantNames(true, read)).map((r) => r.name)).toEqual([
      'Chez Fatimé',
      'Le Palace Fermé',
      'Snack Rapide',
    ]);
    expect(calls).toEqual(['admin:1']);
  });
});
