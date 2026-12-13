/** One page of a server list. */
export type PageReader<T> = (
  page: number,
) => Promise<{ readonly items: readonly T[]; readonly total: number }>;

/**
 * FEAT-034 (SPEC-034-02 R4): every page of a server list (50 at most per page), in order, until
 * its total — or an empty page, or `maxPages` (a guard against a total that keeps growing).
 */
export async function readAllPages<T>(read: PageReader<T>, maxPages = 20): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const result = await read(page);
    all.push(...result.items);
    if (result.items.length === 0 || all.length >= result.total) break;
  }
  return all;
}

interface Named {
  readonly id: string;
  readonly name: string;
}

/**
 * SPEC-034-02 R4, SC06: the restaurants by name, sorted. A full admin reads the admin list (every
 * state); others — support — may not, and read the public catalogue (published restaurants only).
 */
export async function restaurantNames(
  fullAdmin: boolean,
  read: { readonly admin: PageReader<Named>; readonly catalogue: PageReader<Named> },
): Promise<Array<{ id: string; name: string }>> {
  const all = await readAllPages(fullAdmin ? read.admin : read.catalogue);
  return all
    .map(({ id, name }) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
