// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSession, getAccessToken, setSession } from './auth-storage';
import { prePaintScript } from './pre-paint';

const root = document.documentElement;

/**
 * A new page load, then the script as its `<head>` runs it: in the page's global scope, before React.
 * The mark of the page before does not survive the load (`setSession` marks the open page).
 */
function loadPage(): void {
  root.removeAttribute('data-session');
  const evaluate: (code: string) => unknown = globalThis.eval;
  evaluate(prePaintScript());
}

function signIn(): void {
  setSession({
    access: 'access-token',
    refresh: 'refresh-token',
    user: { id: 'u-1', phone: '+23566000001', fullName: 'Client Test', roles: ['customer'] },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  root.removeAttribute('data-session');
  window.localStorage.clear();
});

describe('SPEC-043-01 v2 point 6 — la marque posée avant le premier affichage', () => {
  it('SPEC-043-01-SC06 — une session gardée : <html> porte data-session', () => {
    signIn();

    loadPage();

    expect(root.hasAttribute('data-session')).toBe(true);
  });

  it('SPEC-043-01-SC06 — un visiteur : aucune marque', () => {
    loadPage();

    expect(root.hasAttribute('data-session')).toBe(false);
  });

  it('SPEC-043-01-SC06 — un jeton sans utilisateur gardé : aucune marque (le salut ne s’afficherait pas)', () => {
    signIn();
    window.localStorage.removeItem('djafat.auth.user');
    expect(getAccessToken()).not.toBeNull();

    loadPage();

    expect(root.hasAttribute('data-session')).toBe(false);
  });

  it('SPEC-043-01 « Erreurs » — le navigateur refuse la lecture : aucune marque, aucune erreur', () => {
    signIn();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage blocked');
    });

    expect(loadPage).not.toThrow();
    expect(root.hasAttribute('data-session')).toBe(false);
  });

  it('SPEC-043-01-SC06 — la marque suit la connexion sans recharger : posée à la connexion, retirée à la déconnexion', () => {
    signIn();
    expect(root.hasAttribute('data-session')).toBe(true);

    clearSession();
    expect(root.hasAttribute('data-session')).toBe(false);
  });

  it('SPEC-043-01 point 6 — le script ne peut pas fermer la balise qui le porte', () => {
    expect(prePaintScript()).not.toMatch(/<\/script/i);
  });
});
