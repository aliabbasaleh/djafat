import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Footer } from './Footer.js';

describe('Footer', () => {
  it('SPEC-025-02-SC01 — le logo (26 px) en tête du pied de page ; la mention « © 2026 DJAFAT » reste', () => {
    render(
      <Footer
        logoSrc="/logo.png"
        tagline="Livraison de repas à N’Djamena, pensée pour l’Afrique."
        columns={[{ title: 'Découvrir', items: [{ label: 'Restaurants', href: '/restaurants' }] }]}
        bottomNote="© 2026 DJAFAT — N’Djamena, Tchad."
      />,
    );
    const logo = screen.getByRole('img', { name: 'DJAFAT' });
    expect(logo).toHaveAttribute('height', '26');
    expect(screen.queryByText('DJAFAT')).toBeNull();
    expect(screen.getByText('© 2026 DJAFAT — N’Djamena, Tchad.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Restaurants' })).toHaveAttribute(
      'href',
      '/restaurants',
    );
  });
});
