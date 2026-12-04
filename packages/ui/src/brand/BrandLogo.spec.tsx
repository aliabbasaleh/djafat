import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandLogo, LOGO_RATIO } from './BrandLogo.js';

describe('BrandLogo', () => {
  it('SPEC-025-02-SC10 — texte de remplacement « DJAFAT », largeur et hauteur réservées', () => {
    render(<BrandLogo src="/logo.png" height={32} />);
    const img = screen.getByRole('img', { name: 'DJAFAT' });
    expect(img).toHaveAttribute('height', '32');
    expect(img).toHaveAttribute('width', String(Math.round(32 * LOGO_RATIO)));
  });

  it('SPEC-025-02-SC01 — garde les proportions du fichier (2023:777) à chaque hauteur', () => {
    expect(LOGO_RATIO).toBeCloseTo(2023 / 777, 10);
    render(<BrandLogo src="/logo.png" height={28} />);
    expect(screen.getByRole('img', { name: 'DJAFAT' })).toHaveAttribute('width', '73');
  });

  it('SPEC-025-02 R1 — la largeur suit les proportions du fichier importé, même s’il change', () => {
    render(
      <BrandLogo
        src={{ src: '/_next/static/media/logo.png', width: 1000, height: 500 }}
        height={40}
      />,
    );
    expect(screen.getByRole('img', { name: 'DJAFAT' })).toHaveAttribute('width', '80');
  });

  it("accepte l'image importée par l'application (StaticImageData)", () => {
    render(
      <BrandLogo
        src={{ src: '/_next/static/media/logo.0a1b2c.png', width: 2023, height: 777 }}
        height={40}
      />,
    );
    const img = screen.getByRole('img', { name: 'DJAFAT' });
    expect(img).toHaveAttribute('height', '40');
    expect(img).toHaveAttribute('width', '104');
  });
});
