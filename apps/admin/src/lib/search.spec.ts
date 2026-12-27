import { describe, expect, it } from 'vitest';
import {
  SEARCH_TEXTS,
  isSearchShortcut,
  nextIndex,
  restaurantHref,
  resultsNote,
  searchOptions,
  searchStatus,
  searchTerm,
  shortcutFor,
  userHref,
  type GroupState,
} from './search';

// FEAT-047 — docs/features/FEAT-047-admin-fin-du-plan (SPEC-047-02 R3, SPEC-047-05 R1 to R7).
// Expected outcomes come from the specs.

describe('searchTerm — a number typed with spaces is searched by its digits (SPEC-047-02 R3)', () => {
  it('SPEC-047-02-SC03 — « 66 00 00 01 » and « +235 66 00 00 01 » find the demo customer; a name is sent as typed', () => {
    expect(searchTerm('66 00 00 01')).toBe('66000001');
    expect(searchTerm('+235 66 00 00 01')).toBe('+23566000001');
    expect(searchTerm('  Ali Mahamat  ')).toBe('Ali Mahamat');
  });

  it('SPEC-047-02 R3 — dots, dashes, parentheses and Arabic digits; « 00 » in front becomes « + »', () => {
    expect(searchTerm('66.00.00.01')).toBe('66000001');
    expect(searchTerm('+235 (66) 00-00-01')).toBe('+23566000001');
    expect(searchTerm('٦٦ ٠٠ ٠٠ ٠١')).toBe('66000001');
    expect(searchTerm('۶۶۰۰۰۰۰۱')).toBe('66000001');
    expect(searchTerm('00235 66 00 00 01')).toBe('+23566000001');
  });

  it('SPEC-047-02 « Erreurs et cas limites » — « +235 » alone, two digits, a foreign number; letters make a name', () => {
    expect(searchTerm('+235')).toBe('+235');
    expect(searchTerm('6 6')).toBe('66');
    expect(searchTerm('+33 6 12 34 56 78')).toBe('+33612345678');
    expect(searchTerm('Restaurant 2')).toBe('Restaurant 2');
    expect(searchTerm('   ')).toBe('');
  });

  it('SPEC-047-05 « Erreurs et cas limites » — cut at 200 characters, the limit of the API', () => {
    expect(searchTerm('a'.repeat(250))).toHaveLength(200);
  });
});

describe('the shortcut (SPEC-047-05 R1)', () => {
  const key = (over: Partial<Parameters<typeof isSearchShortcut>[0]>) => ({
    key: 'k',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...over,
  });

  it('SPEC-047-05-SC06 — Ctrl K opens, ⌘ K on a Mac; « K » alone, Ctrl K with Shift or Alt do not', () => {
    expect(isSearchShortcut(key({ ctrlKey: true }), false)).toBe(true);
    expect(isSearchShortcut(key({ ctrlKey: true, key: 'K' }), false)).toBe(true);
    expect(isSearchShortcut(key({ metaKey: true }), true)).toBe(true);
    expect(isSearchShortcut(key({}), false)).toBe(false);
    expect(isSearchShortcut(key({ ctrlKey: true, shiftKey: true }), false)).toBe(false);
    expect(isSearchShortcut(key({ ctrlKey: true, altKey: true }), false)).toBe(false);
    // A Mac keeps Ctrl K for its text fields (erase to the end of the line); elsewhere ⌘ is not there.
    expect(isSearchShortcut(key({ ctrlKey: true }), true)).toBe(false);
    expect(isSearchShortcut(key({ metaKey: true }), false)).toBe(false);
    expect(isSearchShortcut(key({ ctrlKey: true, key: 'j' }), false)).toBe(false);
  });

  it('SPEC-047-05 R1 — the shortcut written out, and for assistive technologies', () => {
    expect(shortcutFor('MacIntel')).toEqual({ mac: true, label: '⌘ K', keys: 'Meta+K' });
    expect(shortcutFor('iPad')).toEqual({ mac: true, label: '⌘ K', keys: 'Meta+K' });
    expect(shortcutFor('Win32')).toEqual({ mac: false, label: 'Ctrl K', keys: 'Control+K' });
    expect(shortcutFor('Linux x86_64')).toEqual({ mac: false, label: 'Ctrl K', keys: 'Control+K' });
  });
});

describe('the results (SPEC-047-05 R3, R5 to R7)', () => {
  const users: GroupState = {
    status: 'ok',
    total: 12,
    items: [
      { kind: 'user', id: 'u1', fullName: 'Ali Mahamat', phone: '+23566000001', status: 'active' },
      { kind: 'user', id: 'u 2', fullName: null, phone: '+23566000009', status: 'active' },
    ],
  };
  const restaurants: GroupState = {
    status: 'ok',
    total: 1,
    items: [{ kind: 'restaurant', id: 'r1', name: 'Chez Fatimé & fils', status: 'paused' }],
  };

  it('SPEC-047-05-SC06 — « Les 5 plus récents sur 12 : précisez la recherche. » only past five', () => {
    expect(resultsNote(5, 12)).toBe('Les 5 plus récents sur 12 : précisez la recherche.');
    expect(resultsNote(2, 2)).toBeNull();
    expect(resultsNote(1, 1)).toBeNull();
  });

  it('SPEC-047-05-SC06 — ↓ after the last comes back to the first, ↑ before the first goes to the last', () => {
    expect(nextIndex(0, 3, 1)).toBe(1);
    expect(nextIndex(2, 3, 1)).toBe(0);
    expect(nextIndex(0, 3, -1)).toBe(2);
    expect(nextIndex(1, 3, -1)).toBe(0);
    expect(nextIndex(-1, 3, 1)).toBe(0);
    expect(nextIndex(0, 0, 1)).toBe(-1);
  });

  it('SPEC-047-05 R3, R7 — a user: name (« Sans nom »), phone, their page; a restaurant: name, state, the filtered list', () => {
    const options = searchOptions(users, restaurants);
    expect(options.map((o) => [o.group, o.title, o.detail, o.href])).toEqual([
      ['users', 'Ali Mahamat', '+23566000001', '/admin/users/u1'],
      ['users', 'Sans nom', '+23566000009', '/admin/users/u%202'],
      [
        'restaurants',
        'Chez Fatimé & fils',
        'En pause',
        '/admin/restaurants?recherche=Chez%20Fatim%C3%A9%20%26%20fils',
      ],
    ]);
    expect(new Set(options.map((o) => o.id)).size).toBe(3);
    expect(userHref('u1')).toBe('/admin/users/u1');
    expect(restaurantHref("L'Étoile")).toBe("/admin/restaurants?recherche=L'%C3%89toile");
  });

  it('SPEC-047-05-SC04 — the states: fewer than 2 characters, reading, nothing found, one group or both failed', () => {
    const loading: GroupState = { status: 'loading' };
    const failed: GroupState = { status: 'error' };
    const none: GroupState = { status: 'ok', total: 0, items: [] };
    expect(searchStatus('a', loading, loading)).toEqual({ kind: 'hint', text: SEARCH_TEXTS.hint });
    expect(SEARCH_TEXTS.hint).toBe('Tapez au moins 2 caractères.');
    expect(searchStatus('al', loading, none)).toEqual({ kind: 'loading', text: 'Recherche…' });
    expect(searchStatus(' zzz ', none, none)).toEqual({
      kind: 'none',
      text: 'Aucun résultat pour « zzz ».',
    });
    expect(searchStatus('ali', failed, restaurants)).toEqual({ kind: 'results', text: null });
    expect(searchStatus('ali', failed, failed)).toEqual({
      kind: 'error',
      text: 'Connexion au serveur impossible.',
    });
    expect(SEARCH_TEXTS.groupError).toBe('Connexion au serveur impossible.');
  });
});
