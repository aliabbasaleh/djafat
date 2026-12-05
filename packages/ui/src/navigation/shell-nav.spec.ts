import { describe, expect, it } from 'vitest';
import { activeHref, badgeText, initials, splitTabs } from './shell-nav.js';

const ADMIN = [
  { href: '/admin', exact: true },
  { href: '/admin/users' },
  { href: '/admin/applications' },
];

describe('shell-nav — la logique du menu commun des consoles', () => {
  it("SPEC-026-01-SC07 — une page de détail allume l'entrée de sa liste ; l'accueil ne s'allume que sur lui-même", () => {
    expect(activeHref('/admin/users/7d1c', ADMIN)).toBe('/admin/users');
    expect(activeHref('/admin/applications/courier/7d1c', ADMIN)).toBe('/admin/applications');
    expect(activeHref('/admin', ADMIN)).toBe('/admin');
    expect(activeHref('/admin/finance', ADMIN)).toBeNull();
    // a longer address that only starts with the same letters is not under the entry
    expect(activeHref('/admin/usersX', ADMIN)).toBeNull();
  });

  it("SPEC-026-01-SC07 — sans « exact », l'accueil d'une console s'allume aussi sur ses sous-pages, l'entrée la plus précise gagne", () => {
    const items = [{ href: '/restaurant' }, { href: '/restaurant/menu' }];
    expect(activeHref('/restaurant/menu', items)).toBe('/restaurant/menu');
    expect(activeHref('/restaurant', items)).toBe('/restaurant');
  });

  it('SPEC-026-01-SC08 — le compteur : rien à 0 ou sans valeur, le nombre, « 99+ » au-delà de 99', () => {
    expect(badgeText(0)).toBeNull();
    expect(badgeText(null)).toBeNull();
    expect(badgeText(undefined)).toBeNull();
    expect(badgeText(-2)).toBeNull();
    expect(badgeText(2.5)).toBeNull();
    expect(badgeText(1)).toBe('1');
    expect(badgeText(3)).toBe('3');
    expect(badgeText(99)).toBe('99');
    expect(badgeText(100)).toBe('99+');
    expect(badgeText(120)).toBe('99+');
  });

  it('SPEC-026-01-SC01 — les onglets dans leur ordre, les autres entrées derrière « Plus » dans le leur', () => {
    const items = ['/r', '/r/menu', '/r/history', '/r/hours', '/r/wallet'].map((href) => ({
      href,
    }));
    const { tabs, more } = splitTabs(items, ['/r', '/r/menu', '/r/history']);
    expect(tabs.map((i) => i.href)).toEqual(['/r', '/r/menu', '/r/history']);
    expect(more.map((i) => i.href)).toEqual(['/r/hours', '/r/wallet']);
  });

  it('SPEC-026-01 « Erreurs et cas limites » — les initiales de la personne connectée', () => {
    expect(initials('Restaurateur Test')).toBe('RT');
    expect(initials('awa')).toBe('A');
    expect(initials('  Fatimé  Abakar Mahamat ')).toBe('FA');
    expect(initials(null)).toBeNull();
    expect(initials('   ')).toBeNull();
  });
});
