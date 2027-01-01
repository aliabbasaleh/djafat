/**
 * FEAT-052 (SPEC-052-01): the categories are DJAFAT's own list — a restaurant picks one for its dish,
 * customers filter by it, an admin adds to it. The list itself lives in the database
 * (`category_types`, first filled by the API's reference data). Pure.
 */
import { placeNameKey } from '../geo/place-name.js';

/** How the list is sorted in the pickers, in this order. A key is stored: never rename one. */
export const CATEGORY_GROUPS = [
  { key: 'plats', label: 'Plats' },
  { key: 'douceurs', label: 'Pains et douceurs' },
  { key: 'boissons', label: 'Boissons' },
  { key: 'autres', label: 'Menus et occasions' },
] as const;
export type CategoryGroup = (typeof CATEGORY_GROUPS)[number]['key'];

/** The words of a name, without case, accents or « œ ». */
function words(text: string): string[] {
  return (
    placeNameKey(text)
      .replaceAll('œ', 'oe')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

/** The stable key of a new category, from its first name: « Jus frais » → « jus_frais ». */
export function categoryKeyOf(label: string): string {
  const key = words(label)
    .join('_')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 40)
    .replace(/^_+|_+$/g, '');
  return key === '' ? 'categorie' : key;
}

/**
 * Whether a typed text finds a name: every word typed starts a word of it (« gri » → « Grillades »,
 * « the cafe » → « Café et thé »). Nothing typed finds everything.
 */
export function nameMatches(typed: string, name: string): boolean {
  const inName = words(name);
  return words(typed).every((start) => inName.some((word) => word.startsWith(start)));
}
