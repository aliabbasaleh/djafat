// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrderHelp } from './OrderHelp';

/** FEAT-042 (SPEC-042-01 point 6, R2): « Un problème avec la commande ? » — WhatsApp and a call. */

const BOTH = { order: '+23566868973', call: '+23522510000' };

describe('OrderHelp — l’aide d’une commande (FEAT-042)', () => {
  it('SPEC-042-01-SC05 — WhatsApp (avec le code de la commande) et Appeler', () => {
    render(<OrderHelp orderCode="DJF-9BE21D2826" numbers={BOTH} />);
    expect(
      screen.getByRole('heading', { name: 'Un problème avec la commande ?' }),
    ).toBeInTheDocument();
    const chat = screen.getByRole('link', { name: 'Écrire à DJAFAT sur WhatsApp (nouvel onglet)' });
    expect(chat).toHaveAttribute(
      'href',
      expect.stringMatching(/^https:\/\/wa\.me\/23566868973\?text=/),
    );
    expect(decodeURIComponent(chat.getAttribute('href') ?? '')).toContain('DJF-9BE21D2826');
    expect(chat).toHaveAttribute('target', '_blank');
    expect(chat).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: 'Appeler DJAFAT' })).toHaveAttribute(
      'href',
      'tel:+23522510000',
    );
  });

  it('SPEC-042-01-SC06 — sans numéro, aucune section', () => {
    const { container } = render(
      <OrderHelp orderCode="DJF-1001" numbers={{ order: '', call: '' }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('SPEC-042-01-SC06 — un seul numéro : le seul bouton de ce numéro', () => {
    render(<OrderHelp orderCode="DJF-1001" numbers={{ order: '', call: '+23522510000' }} />);
    expect(
      screen.queryByRole('link', { name: 'Écrire à DJAFAT sur WhatsApp (nouvel onglet)' }),
    ).toBeNull();
    expect(screen.getByRole('link', { name: 'Appeler DJAFAT' })).toBeInTheDocument();
  });
});
