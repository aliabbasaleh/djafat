import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Header } from './Header.js';

describe('Header', () => {
  it('SPEC-025-02-SC01 — le logo dans un lien vers « / » nommé « DJAFAT — accueil »', () => {
    render(
      <Header
        logoSrc="/logo.png"
        locationLabel="N’Djamena"
        navItems={[{ label: 'Mes adresses', href: '/adresses' }]}
      />,
    );
    const link = screen.getByRole('link', { name: 'DJAFAT — accueil' });
    expect(link).toHaveAttribute('href', '/');
    expect(link.querySelector('img')).toHaveAttribute('alt', 'DJAFAT');
    expect(screen.queryByText('DJAFAT')).toBeNull();
    expect(screen.getByRole('link', { name: 'Mes adresses' })).toHaveAttribute('href', '/adresses');
  });

  it('SPEC-025-02-SC02 — console : le logo puis « Admin », lien vers /admin nommé « DJAFAT Admin — accueil »', () => {
    render(<Header logoSrc="/logo.png" appName="Admin" logoHref="/admin" />);
    const link = screen.getByRole('link', { name: 'DJAFAT Admin — accueil' });
    expect(link).toHaveAttribute('href', '/admin');
    expect(link.querySelector('img')).toHaveAttribute('alt', 'DJAFAT');
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.queryByText('DJAFAT Admin')).toBeNull();
  });

  it('SPEC-025-04-SC02 — la pastille du lieu montre une icône dessinée, sans emoji', () => {
    render(<Header logoSrc="/logo.png" locationLabel="N’Djamena" />);
    const pill = screen.getByText('N’Djamena').closest('span');
    expect(pill?.querySelector('svg')).not.toBeNull();
    expect(pill?.textContent).toBe('N’Djamena');
  });

  it("SPEC-025-06-SC01 — l'en-tête dit s'il a une recherche, pour ne pas lui réserver de colonne (R7)", () => {
    const { container, rerender } = render(<Header logoSrc="/logo.png" appName="Restaurant" />);
    expect(container.querySelector('header')).toHaveAttribute('data-search', 'absent');
    rerender(<Header logoSrc="/logo.png" search={<input aria-label="Rechercher" />} />);
    expect(container.querySelector('header')).toHaveAttribute('data-search', 'present');
  });
});
