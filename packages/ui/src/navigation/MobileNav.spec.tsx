import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Icon } from '../icons/Icon.js';
import { MobileNav } from './MobileNav.js';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

const ITEMS = [
  { label: 'Accueil', icon: <Icon name="house" />, href: '/' },
  { label: 'Restaurants', icon: <Icon name="utensils" />, href: '/restaurants' },
  { label: 'Panier', icon: <Icon name="shopping-bag" />, href: '/panier' },
  { label: 'Adresses', icon: <Icon name="map-pin" />, href: '/adresses' },
  { label: 'Profil', icon: <Icon name="user" />, href: '/profil' },
];

describe('MobileNav', () => {
  it("SPEC-025-04-SC05 — l'onglet actif porte aria-current ; mêmes libellés, mêmes liens, icônes dessinées", () => {
    render(<MobileNav items={ITEMS} />);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Accueil', '/'],
      ['Restaurants', '/restaurants'],
      ['Panier', '/panier'],
      ['Adresses', '/adresses'],
      ['Profil', '/profil'],
    ]);
    expect(screen.getByRole('link', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page');
    for (const name of ['Restaurants', 'Panier', 'Adresses', 'Profil']) {
      expect(screen.getByRole('link', { name })).not.toHaveAttribute('aria-current');
    }
    expect(document.querySelectorAll('nav svg[aria-hidden="true"]')).toHaveLength(5);
  });
});
