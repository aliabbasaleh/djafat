/**
 * FEAT-027 (SPEC-027-02): the site's suggestions, found in the browser — the API finds whole words
 * only in a restaurant's name (audit `API-03`: « fat » does not find « Chez Fatimé »). Pure, so it
 * is tested without a page.
 */

export interface SearchRestaurant {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly availability: string;
}
export interface SearchCategory {
  readonly name: string;
  /** FEAT-052: its key in DJAFAT's list, for the filter; null or absent: a search of its name. */
  readonly kind?: string | null;
  readonly restaurantCount: number;
}
export interface Suggestions {
  readonly restaurants: readonly SearchRestaurant[];
  readonly categories: readonly SearchCategory[];
}

/** R2: from the second character. */
export const MIN_QUERY_LENGTH = 2;
/** R2: at most this many of each kind. */
export const MAX_PER_KIND = 5;

/** Lower case, no accents, no surrounding spaces: « Chez FATIMÉ » → « chez fatime ». */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function contains(name: string, query: string): boolean {
  return foldText(name).includes(query);
}

/** 0 when a word of the name starts with the text, 1 when the text is inside a word. */
function rank(name: string, query: string): number {
  const folded = foldText(name);
  return folded.split(/[\s'’-]+/).some((word) => word.startsWith(query)) ? 0 : 1;
}

function pick<T extends { readonly name: string }>(items: readonly T[], query: string): T[] {
  return items
    .filter((item) => contains(item.name, query))
    .sort((a, b) => rank(a.name, query) - rank(b.name, query) || a.name.localeCompare(b.name, 'fr'))
    .slice(0, MAX_PER_KIND);
}

/** R2: the restaurants and categories to propose for the text; `null` before 2 characters. */
export function suggest(
  query: string,
  restaurants: readonly SearchRestaurant[],
  categories: readonly SearchCategory[],
): Suggestions | null {
  const folded = foldText(query);
  if (folded.length < MIN_QUERY_LENGTH) return null;
  return { restaurants: pick(restaurants, folded), categories: pick(categories, folded) };
}

/** R9: what the server found by a dish or a category — not by the name, already proposed. */
export function menuMatches(
  found: readonly SearchRestaurant[],
  query: string,
): readonly SearchRestaurant[] {
  const folded = foldText(query);
  return found.filter((item) => !contains(item.name, folded)).slice(0, MAX_PER_KIND);
}

/** The characters between two words of a name (as `rank` splits them). */
const WORD_GAP = /[\s'’-]/;

/**
 * FEAT-027-VIS03, VIS05: where the text is in a name, to underline it — accents and capitals aside
 * (R2); at the start of a word when there is one, as R2 ranks them, else the first place. Absent,
 * or an empty text: `null`.
 */
export function highlightRange(
  name: string,
  query: string,
): { readonly start: number; readonly end: number } | null {
  const wanted = foldText(query);
  if (wanted.length === 0) return null;
  // The name folded character by character, each folded character knowing where it came from.
  let folded = '';
  const from: number[] = [];
  for (let i = 0; i < name.length; i += 1) {
    const piece = name[i]!.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (const char of piece) {
      folded += char;
      from.push(i);
    }
  }
  let best = -1;
  for (let at = folded.indexOf(wanted); at !== -1; at = folded.indexOf(wanted, at + 1)) {
    if (at === 0 || WORD_GAP.test(folded[at - 1]!)) {
      best = at;
      break;
    }
    if (best === -1) best = at;
  }
  if (best === -1) return null;
  return { start: from[best]!, end: from[best + wanted.length - 1]! + 1 };
}

/** UI: how many suggestions, said to screen readers. */
export function suggestionsLabel(count: number): string {
  if (count === 0) return 'Aucune suggestion';
  return count === 1 ? '1 suggestion' : `${count} suggestions`;
}

/**
 * R5: the results page — what the API found (dishes, categories, whole words), then the restaurants
 * whose name contains the text and that it did not find. Never the same restaurant twice.
 */
export function mergeResults<T extends { readonly id: string; readonly name: string }>(
  fromApi: readonly T[],
  all: readonly T[],
  query: string,
): T[] {
  const folded = foldText(query);
  const seen = new Set(fromApi.map((r) => r.id));
  const byName =
    folded.length === 0 ? [] : all.filter((r) => !seen.has(r.id) && contains(r.name, folded));
  return [...fromApi, ...byName];
}
