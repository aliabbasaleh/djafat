// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SiteFooter } from './SiteFooter';

vi.hoisted(() => {
  process.env['NEXT_PUBLIC_DJAFAT_ORDER_NUMBER'] = '+23566868973';
});

describe('SPEC-031-03 — le pied de page et ses pages', () => {
  it('SPEC-031-03-SC01 — cinq liens, dans l’ordre, vers leurs pages ; rien d’autre', () => {
    const { container } = render(<SiteFooter />);
    const nav = screen.getByRole('navigation', { name: 'Informations' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['Confidentialité', '/confidentialite'],
      ['Conditions d’utilisation', '/conditions'],
      ['Accessibilité', '/accessibilite'],
      ['À propos', '/a-propos'],
      ['Contact', '/contact'],
    ]);
    expect(container.querySelectorAll('a')).toHaveLength(5);
    expect(container.querySelector('img')).toBeNull();
  });

  it('SPEC-031-03-SC02 — chaque page a son titre ; « À propos » mène aux inscriptions, « Contact » à WhatsApp', async () => {
    const pages = [
      ['Confidentialité', (await import('@/app/confidentialite/page')).default],
      ['Accessibilité', (await import('@/app/accessibilite/page')).default],
      ['À propos', (await import('@/app/a-propos/page')).default],
      ['Contact', (await import('@/app/contact/page')).default],
    ] as const;
    for (const [title, Page] of pages) {
      const { unmount } = render(<Page />);
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      if (title === 'À propos') {
        expect(screen.getByRole('link', { name: 'devenir livreur' })).toHaveAttribute(
          'href',
          '/compte?inscription=livreur',
        );
        expect(screen.getByRole('link', { name: 'inscrire mon restaurant' })).toHaveAttribute(
          'href',
          '/compte?inscription=restaurant',
        );
      }
      if (title === 'Contact') {
        // WhatsApp, and the phone (the order number when no call number is set).
        expect(
          screen
            .getAllByRole('link', { name: '+235 66 86 89 73' })
            .map((a) => a.getAttribute('href')),
        ).toEqual(['https://wa.me/23566868973', 'tel:+23566868973']);
      }
      unmount();
    }
  });
});
