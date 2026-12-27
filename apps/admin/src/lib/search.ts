import { RESTAURANT_STATUS, wordsOf } from './labels';

/**
 * FEAT-047 — the console's search: the text sent to the API (SPEC-047-02 R3), the Ctrl K shortcut
 * and what the search window shows (SPEC-047-05). No React here: the window
 * (`components/SearchDialog.tsx`) and the users page use these rules.
 */

/** SPEC-047-05 R4: the search starts at 2 characters, 250 ms after the last key, 5 per group. */
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_DELAY_MS = 250;
export const SEARCH_LIMIT = 5;
/** SPEC-047-05 « Erreurs et cas limites »: the API refuses a search of more than 200 characters. */
const SEARCH_MAX_LENGTH = 200;

/** Arabic-Indic and Persian digits typed or pasted, read as 0–9 (as the SDK's forms do). */
function asciiDigits(value: string): string {
  return value.replace(/[٠-٩۰-۹]/g, (d) => String((d.codePointAt(0) ?? 0) & 0xf));
}

/** Digits (Arabic ones too), spaces, dots, dashes, parentheses, and a « + » first: a number. */
const PHONE_LIKE = /^\+?[\d٠-٩۰-۹\s.()-]+$/;
const HAS_DIGIT = /[\d٠-٩۰-۹]/;

/**
 * SPEC-047-02 R3: what a search sends. A number typed with spaces (« 66 00 00 01 ») is sent as its
 * digits, with its « + » (« 00 » in front becomes « + »), so the server's `contains` on the stored
 * `+235…` finds it; any other text (a name) as typed, without the blanks at its ends.
 */
export function searchTerm(typed: string): string {
  const text = typed.trim();
  if (!PHONE_LIKE.test(text) || !HAS_DIGIT.test(text)) return text.slice(0, SEARCH_MAX_LENGTH);
  const digits = asciiDigits(text).replace(/\D/g, '');
  if (text.startsWith('+')) return `+${digits}`.slice(0, SEARCH_MAX_LENGTH);
  if (digits.startsWith('00')) return `+${digits.slice(2)}`.slice(0, SEARCH_MAX_LENGTH);
  return digits.slice(0, SEARCH_MAX_LENGTH);
}

/** The keys of a key press, as a `KeyboardEvent` has them. */
export interface KeyPress {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  readonly shiftKey: boolean;
}

/**
 * SPEC-047-05 R1: Ctrl K, or ⌘ K on a Mac — nothing else held. A Mac keeps Ctrl K for its text
 * fields (it erases to the end of the line).
 */
export function isSearchShortcut(press: KeyPress, mac: boolean): boolean {
  if (press.key.toLowerCase() !== 'k' || press.altKey || press.shiftKey) return false;
  return mac ? press.metaKey && !press.ctrlKey : press.ctrlKey && !press.metaKey;
}

/** SPEC-047-05 R1: the shortcut of this computer, written out and for assistive technologies. */
export function shortcutFor(platform: string): {
  readonly mac: boolean;
  readonly label: string;
  readonly keys: string;
} {
  return /Mac|iPhone|iPad|iPod/.test(platform)
    ? { mac: true, label: '⌘ K', keys: 'Meta+K' }
    : { mac: false, label: 'Ctrl K', keys: 'Control+K' };
}

/** SPEC-047-05 R6: ↓ and ↑ go to the next or previous result, from the last back to the first. */
export function nextIndex(current: number, count: number, step: 1 | -1): number {
  if (count <= 0) return -1;
  if (current < 0) return step === 1 ? 0 : count - 1;
  return (current + step + count) % count;
}

/** SPEC-047-05 R3: past 5 in a group, the line that says only the latest are shown. */
export function resultsNote(shown: number, total: number): string | null {
  return total > shown ? `Les ${shown} plus récents sur ${total} : précisez la recherche.` : null;
}

/** SPEC-047-05 R7: a user opens their page… */
export function userHref(id: string): string {
  return `/admin/users/${encodeURIComponent(id)}`;
}

/** …a restaurant, the restaurants page filtered on its name (it has no page of its own). */
export function restaurantHref(name: string): string {
  return `/admin/restaurants?recherche=${encodeURIComponent(name)}`;
}

export interface UserFound {
  readonly kind: 'user';
  readonly id: string;
  readonly fullName: string | null;
  readonly phone: string;
  readonly status: string;
}

export interface RestaurantFound {
  readonly kind: 'restaurant';
  readonly id: string;
  readonly name: string;
  readonly status: string;
}

/** One group of results: still read, failed, or read (`total`: how many the API has). */
export type GroupState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | {
      readonly status: 'ok';
      readonly items: ReadonlyArray<UserFound | RestaurantFound>;
      readonly total: number;
    };

/** A result of the window: its DOM id, its group, what it shows and where it leads. */
export interface SearchOption {
  readonly id: string;
  readonly group: 'users' | 'restaurants';
  readonly title: string;
  readonly detail: string;
  readonly href: string;
}

function optionOf(found: UserFound | RestaurantFound): SearchOption {
  if (found.kind === 'user') {
    return {
      id: `recherche-utilisateur-${found.id}`,
      group: 'users',
      title: found.fullName?.trim() ? found.fullName.trim() : 'Sans nom',
      detail: found.phone,
      href: userHref(found.id),
    };
  }
  return {
    id: `recherche-restaurant-${found.id}`,
    group: 'restaurants',
    title: found.name,
    detail: wordsOf(RESTAURANT_STATUS, found.status),
    href: restaurantHref(found.name),
  };
}

/** SPEC-047-05 R3, R6: the results in the keyboard's order — the users, then the restaurants. */
export function searchOptions(users: GroupState, restaurants: GroupState): SearchOption[] {
  return [users, restaurants].flatMap((group) =>
    group.status === 'ok' ? group.items.map(optionOf) : [],
  );
}

export const SEARCH_TEXTS = {
  hint: 'Tapez au moins 2 caractères.',
  loading: 'Recherche…',
  none: (typed: string) => `Aucun résultat pour « ${typed.trim()} ».`,
  groupError: 'Connexion au serveur impossible.',
} as const;

/** SPEC-047-05 R5: what the window says, from the text typed and its two groups. */
export function searchStatus(
  typed: string,
  users: GroupState,
  restaurants: GroupState,
): {
  readonly kind: 'hint' | 'loading' | 'none' | 'error' | 'results';
  readonly text: string | null;
} {
  if (searchTerm(typed).length < SEARCH_MIN_LENGTH)
    return { kind: 'hint', text: SEARCH_TEXTS.hint };
  if (users.status === 'loading' || restaurants.status === 'loading') {
    return { kind: 'loading', text: SEARCH_TEXTS.loading };
  }
  if (users.status === 'error' && restaurants.status === 'error') {
    return { kind: 'error', text: SEARCH_TEXTS.groupError };
  }
  if (
    searchOptions(users, restaurants).length === 0 &&
    users.status === 'ok' &&
    restaurants.status === 'ok'
  ) {
    return { kind: 'none', text: SEARCH_TEXTS.none(typed) };
  }
  return { kind: 'results', text: null };
}
