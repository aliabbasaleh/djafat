import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthBrand } from './AuthBrand.js';

describe('AuthBrand', () => {
  it("SPEC-025-02-SC03 — le logo de 40 px est au-dessus d'un titre de niveau 1 « Admin »", () => {
    render(
      <AuthBrand
        logo="/logo.png"
        appName="Admin"
        intro="Connexion réservée au personnel administratif."
      />,
    );
    const img = screen.getByRole('img', { name: 'DJAFAT' });
    const heading = screen.getByRole('heading', { level: 1, name: 'Admin' });
    expect(img).toHaveAttribute('height', '40');
    expect(img.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('Connexion réservée au personnel administratif.')).toBeInTheDocument();
    expect(screen.queryByText('DJAFAT Admin')).toBeNull();
  });

  it('SPEC-025-02-SC03 — même chose pour la console restaurant', () => {
    render(<AuthBrand logo="/logo.png" appName="Restaurant" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Restaurant' })).toBeInTheDocument();
    expect(screen.queryByText('DJAFAT Restaurant')).toBeNull();
  });
});
