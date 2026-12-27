import { afterEach, describe, expect, it, vi } from 'vitest';
import type { loadCatalogIndex as LoadCatalogIndex } from './catalog-index';

type CatalogClient = Parameters<typeof LoadCatalogIndex>[0];

/** The public list with Chez Fatimé in the given state (a fake of `catalog`). */
function catalogue() {
  let availability = 'CLOSED';
  const listRestaurants = vi.fn(() =>
    Promise.resolve({
      items: [
        {
          id: 'r-fatime',
          slug: 'chez-fatime',
          name: 'Chez Fatimé',
          availability,
          minOrder: { minor: '2000', currency: 'XAF' },
        },
      ],
      page: 1,
      limit: 50,
      total: 1,
      totalPages: 1,
    }),
  );
  const listCategories = vi.fn(() => Promise.resolve([]));
  return {
    client: { catalog: { listRestaurants, listCategories } } as unknown as CatalogClient,
    listRestaurants,
    open: () => {
      availability = 'OPEN';
    },
  };
}

/** The module as a new page load has it: nothing read yet. */
async function freshModule() {
  vi.resetModules();
  return import('./catalog-index');
}

afterEach(() => {
  vi.useRealTimers();
});

describe('FEAT-043-Q28 — la liste publique relue après 5 minutes (l’état des restaurants change)', () => {
  it('SPEC-043-02 point 4 — lue une fois, puis gardée pendant 5 minutes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-20T10:00:00Z'));
    const { loadCatalogIndex, CATALOG_INDEX_MAX_AGE_MS } = await freshModule();
    const fake = catalogue();

    await loadCatalogIndex(fake.client);
    vi.setSystemTime(new Date(Date.parse('2026-12-20T10:00:00Z') + CATALOG_INDEX_MAX_AGE_MS));
    await loadCatalogIndex(fake.client);

    expect(CATALOG_INDEX_MAX_AGE_MS).toBe(5 * 60_000);
    expect(fake.listRestaurants).toHaveBeenCalledTimes(1);
  });

  it('SPEC-043-02 point 4 — au-delà, relue : un restaurant ouvert entre-temps n’est plus dit fermé', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-20T10:00:00Z'));
    const { loadCatalogIndex, CATALOG_INDEX_MAX_AGE_MS } = await freshModule();
    const fake = catalogue();

    const before = await loadCatalogIndex(fake.client);
    fake.open();
    vi.setSystemTime(new Date(Date.parse('2026-12-20T10:00:00Z') + CATALOG_INDEX_MAX_AGE_MS + 1));
    const after = await loadCatalogIndex(fake.client);

    expect(before.availabilityById['r-fatime']).toBe('CLOSED');
    expect(after.availabilityById['r-fatime']).toBe('OPEN');
    expect(fake.listRestaurants).toHaveBeenCalledTimes(2);
  });
});
