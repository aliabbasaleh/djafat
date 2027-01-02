import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthScreen, AuthScreenPending } from './AuthScreen.js';
import { ChannelRow } from './ChannelRow.js';
import { HelpLine } from './HelpLine.js';
import { StepIn } from './StepIn.js';
import { SuccessCheck } from './SuccessCheck.js';

// Tests run from the package folder (as `brand-invariants.spec.ts`).
const css = readFileSync(join(process.cwd(), 'src', 'auth', 'Auth.module.css'), 'utf8');

const pages = { signin: '/login', signup: '/signup' };

describe('SPEC-055-01 — la carte de connexion et d’inscription de tous les portails', () => {
  it('SPEC-055-01-SC01, SPEC-025-02-SC03 — le logo, le portail en titre de niveau 1, puis le formulaire ; aucune autre image', () => {
    render(
      <AuthScreen logo="/logo.png" portal="Admin" current="signin" switcher={pages}>
        <p>Formulaire</p>
      </AuthScreen>,
    );
    const logo = screen.getByRole('img', { name: 'DJAFAT' });
    const title = screen.getByRole('heading', { level: 1, name: 'Admin' });
    const form = screen.getByText('Formulaire');
    expect(screen.getAllByRole('img')).toEqual([logo]);
    expect(logo.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(title.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // A console's logo leads nowhere.
    expect(screen.queryByRole('link', { name: /accueil/ })).toBeNull();
  });

  it('SPEC-055-01-SC02 — consoles : deux liens, la page ouverte dite aux lecteurs d’écran', () => {
    render(
      <AuthScreen logo="/logo.png" portal="Restaurant" current="signup" switcher={pages}>
        <p>Formulaire</p>
      </AuthScreen>,
    );
    const signin = screen.getByRole('link', { name: 'Se connecter' });
    const signup = screen.getByRole('link', { name: 'Créer un compte' });
    expect(signin).toHaveAttribute('href', '/login');
    expect(signin).not.toHaveAttribute('aria-current');
    expect(signup).toHaveAttribute('href', '/signup');
    expect(signup).toHaveAttribute('aria-current', 'page');
  });

  it('SPEC-055-01-SC02 — site : deux onglets de la même page ; le logo mène à l’accueil', () => {
    const onChange = vi.fn();
    render(
      <AuthScreen
        logo="/logo.png"
        logoHref="/"
        portal="Mon compte"
        current="signin"
        switcher={{ onChange }}
      >
        <p>Formulaire</p>
      </AuthScreen>,
    );
    expect(screen.getByRole('link', { name: 'DJAFAT, accueil' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('tab', { name: 'Se connecter' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Créer un compte' }));
    expect(onChange).toHaveBeenCalledWith('signup');
  });

  it('SPEC-055-01-SC03 — une étape suivante se signale, et la feuille de style retire alors le choix', () => {
    const { container, rerender } = render(<StepIn later>Code</StepIn>);
    expect(container.querySelector('[data-auth-step="later"]')).not.toBeNull();
    rerender(<StepIn>Formulaire</StepIn>);
    expect(container.querySelector('[data-auth-step]')).toBeNull();
    expect(css).toMatch(/\.card:has\(\[data-auth-step='later'\]\) \.switch \{\s*display: none;/);
  });

  it('SPEC-055-01-SC04 — la route décorative ne s’affiche que dès 905 px, cachée aux lecteurs d’écran', () => {
    const { container } = render(
      <AuthScreen logo="/logo.png" portal="Admin" current="signin" switcher={pages}>
        <p>Formulaire</p>
      </AuthScreen>,
    );
    expect(container.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(css).toMatch(/\.route \{\s*display: none;/);
    expect(css).toMatch(/@media \(min-width: 905px\) \{\s*\.route \{\s*display: block;/);
  });

  it('SPEC-055-02-SC03 — avant le formulaire, la carte a déjà le logo et le nom du portail', () => {
    const { container } = render(<AuthScreenPending logo="/logo.png" portal="Mon compte" />);
    expect(screen.getByRole('img', { name: 'DJAFAT' })).toBeInTheDocument();
    expect(screen.getByText('Mon compte')).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
  });

  it('SPEC-055-01-SC06 — les façons de recevoir un code : celle qui manque est désactivée et le dit en mots', () => {
    const onSelect = vi.fn();
    const sms = { id: 'sms', label: 'SMS', enabled: true, note: null } as const;
    render(
      <ChannelRow
        label="Recevoir un code par"
        buttons={[
          sms,
          { id: 'whatsapp', label: 'WhatsApp', enabled: false, note: 'Bientôt disponible' },
        ]}
        onSelect={onSelect}
      />,
    );
    expect(screen.getByRole('group', { name: 'Recevoir un code par' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /WhatsApp\s*Bientôt disponible/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'SMS' }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith(sms);
  });
});

describe('SPEC-029-01 — la ligne d’aide', () => {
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
      /@media \(prefers-reduced-motion: reduce\) \{\s*\.stepIn,\s*\.successIcon,\s*\.routeDrawn,\s*\.switch::before \{\s*animation: none;/,
    );
  });

  it('R8 — « Compte créé » est annoncé, avec sa coche', () => {
    render(<SuccessCheck text="Compte créé" />);
    expect(screen.getByRole('status')).toHaveTextContent('Compte créé');
    expect(screen.getByRole('status').querySelector('svg')).not.toBeNull();
  });
});
