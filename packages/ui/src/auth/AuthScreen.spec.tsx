import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthScreen } from './AuthScreen.js';
import { HelpLine } from './HelpLine.js';
import { SuccessCheck } from './SuccessCheck.js';

// Tests run from the package folder (as `brand-invariants.spec.ts`).
const css = readFileSync(join(process.cwd(), 'src', 'auth', 'Auth.module.css'), 'utf8');

describe('SPEC-029-01 — l’écran de connexion du kit', () => {
  it('R1 — la photo décorative et sa phrase, puis le formulaire', () => {
    render(
      <AuthScreen
        photo={<img src="/connexion.jpg" alt="" />}
        caption={{
          title: 'Vos plats préférés de N’Djamena, livrés chez vous.',
          text: 'Espèces ou mobile money',
        }}
        variant="embedded"
      >
        <h1>Mon compte</h1>
      </AuthScreen>,
    );
    expect(
      screen.getByText('Vos plats préférés de N’Djamena, livrés chez vous.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('presentation')).toHaveAttribute('alt', '');
    const title = screen.getByRole('heading', { name: 'Mon compte' });
    const caption = screen.getByText('Espèces ou mobile money');
    expect(caption.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('R2 — la photo ne s’affiche que dès 905 px (règle des feuilles de style)', () => {
    expect(css).toMatch(/\.photo \{\s*display: none;/);
    expect(css).toMatch(
      /@media \(min-width: 905px\)[\s\S]*\.photo \{\s*position: relative;\s*display: block;/,
    );
  });

  it('SPEC-029-01-SC03 (kit) — la ligne d’aide ouvre WhatsApp dans un nouvel onglet ; sans adresse, rien', () => {
    const { rerender, container } = render(<HelpLine href="https://wa.me/23566868973" />);
    const link = screen.getByRole('link', { name: 'Écrivez-nous sur WhatsApp' });
    expect(link).toHaveAttribute('href', 'https://wa.me/23566868973');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByText(/Besoin d’aide/)).toBeInTheDocument();
    rerender(<HelpLine href={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('SPEC-029-04 — transitions et coche', () => {
  it('SPEC-029-04-SC07 — l’étape glisse de 12 px en 0,2 s ; rien ne bouge si l’appareil demande moins d’animations', () => {
    expect(css).toMatch(/\.stepIn \{\s*animation: djafat-step-in 200ms ease-out;/);
    expect(css).toMatch(/transform: translateX\(12px\)/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.stepIn,\s*\.successIcon \{\s*animation: none;/,
    );
  });

  it('R8 — « Compte créé » est annoncé, avec sa coche', () => {
    render(<SuccessCheck text="Compte créé" />);
    expect(screen.getByRole('status')).toHaveTextContent('Compte créé');
    expect(screen.getByRole('status').querySelector('svg')).not.toBeNull();
  });
});
