import { Prisma } from '@prisma/client';

/**
 * B-40 (SPEC-027-02 v4, audit API-03): the catalogue search by the start of a word — « pou » finds
 * « Poulet braisé ». PostgreSQL's French full-text search knows whole words only, and drops the short
 * ones (« sa », « la »); this rule stands beside it.
 *
 * The accents go into the pattern, never out of the names: this runs on every dish of the catalogue,
 * and folding 20 000 names took ten times longer than matching them.
 */

/** The words typed: letters and digits only, so nothing left is special in a pattern. */
export function searchWords(text: string): string[] {
  return text.normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];
}

const SAME_LETTER = ['aàâä', 'cç', 'eéèêë', 'iîï', 'oôö', 'uùûü', 'yÿ'];
const ONE_LETTER_FOR_TWO = new Map([
  ['ae', 'æ'],
  ['oe', 'œ'],
]);
const APOSTROPHE = "['’]?";

/** A letter with or without its accent. */
function anyAccent(letter: string): string {
  return SAME_LETTER.find((group) => group.includes(letter)) ?? letter;
}

/**
 * The PostgreSQL pattern (for `~*`) of a name holding a word that starts with `word`. Accents do not
 * matter, « œ » is « oe », and an apostrophe may be left out: « djam » and « ndjam » both find
 * « Pizza N'Djam ».
 */
export function wordStartPattern(word: string): string {
  const letters = [...word.toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae')].map(
    anyAccent,
  );
  const parts: string[] = [];
  for (let i = 0; i < letters.length; i += 1) {
    const letter = letters[i] ?? '';
    const next = letters[i + 1];
    const joined = ONE_LETTER_FOR_TWO.get(`${letter.charAt(0)}${next?.charAt(0) ?? 'e'}`);
    if (joined && next === undefined) {
      // The last letter typed: « bo » is already the start of « bœuf ».
      parts.push(`[${letter}${joined}]`);
    } else if (joined && next !== undefined) {
      parts.push(`(?:${joined}|[${letter}]${APOSTROPHE}[${next}])`);
      i += 1;
    } else {
      parts.push(letter.length > 1 ? `[${letter}]` : letter);
    }
  }
  return `(?:^|[^[:alnum:]])${parts.join(APOSTROPHE)}`;
}

/** Every word typed starts a word of `name`, in any order. */
export function nameStartsWithWords(name: Prisma.Sql, words: readonly string[]): Prisma.Sql {
  if (words.length === 0) return Prisma.sql`false`;
  return Prisma.sql`${name} ~* ALL (${words.map(wordStartPattern)}::text[])`;
}
