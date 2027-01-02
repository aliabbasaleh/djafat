// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSession, getAccessToken, setSession } from './auth-storage';
import { earlySearchScript, prePaintScript } from './pre-paint';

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

describe('SPEC-055-02 R1 — la carte seule dès le premier affichage', () => {
  afterEach(() => {
    root.removeAttribute('data-auth-page');
    window.history.replaceState(null, '', '/');
  });

  it('SPEC-055-02-SC03 — « Mon compte » sans session : la marque est là avant React', () => {
    window.history.replaceState(null, '', '/compte?onglet=inscription');
    loadPage();
    expect(root.hasAttribute('data-auth-page')).toBe(true);
  });

  it('SPEC-055-02-SC03 — connecté, ou sur une autre page : aucune marque', () => {
    loadPage();
    expect(root.hasAttribute('data-auth-page')).toBe(false);
    signIn();
    window.history.replaceState(null, '', '/compte');
    loadPage();
    expect(root.hasAttribute('data-auth-page')).toBe(false);
  });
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

describe('SPEC-027-02-SC14 — la loupe avant les scripts du site', () => {
  /** The bar as the server sends it, then the script of the `<head>`. */
  function openPage(): { magnifier: HTMLElement; field: HTMLInputElement } {
    document.body.innerHTML =
      '<div data-site-search=""><form><input type="search" value="grill"></form></div>' +
      '<button type="button" data-search-open=""><svg></svg></button>';
    return {
      magnifier: document.querySelector<HTMLElement>('[data-search-open]')!,
      field: document.querySelector('input')!,
    };
  }
  // One document for the file: its listeners are added once, as in a page.
  const evaluate: (code: string) => unknown = globalThis.eval;
  evaluate(earlySearchScript());

  afterEach(() => {
    root.removeAttribute('data-early-search');
    root.removeAttribute('data-search-ready');
    document.body.innerHTML = '';
  });

  it('la toucher montre le champ, avec le focus, et garde ce qui est tapé ; la retoucher le cache', () => {
    const { magnifier, field } = openPage();
    magnifier.querySelector('svg')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(root.getAttribute('data-early-search')).toBe('grill');
    expect(document.activeElement).toBe(field);

    field.value = 'pou';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    expect(root.getAttribute('data-early-search')).toBe('pou');

    magnifier.click();
    expect(root.hasAttribute('data-early-search')).toBe(false);
  });

  it('les scripts du site arrivés, il ne fait plus rien', () => {
    const { magnifier } = openPage();
    root.setAttribute('data-search-ready', '');
    magnifier.click();
    expect(root.hasAttribute('data-early-search')).toBe(false);
  });

  it('le script ne peut pas fermer la balise qui le porte', () => {
    expect(earlySearchScript()).not.toMatch(/<\/script/i);
  });
});
