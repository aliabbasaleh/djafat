// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { OrderStatus } from '@djafat/sdk';
import { OrderTracker } from './OrderTracker';

/** FEAT-042 (SPEC-042-01): the current step first — a drawn icon, its title as the page's title. */

const TITLES: Record<OrderStatus, string> = {
  draft: 'Brouillon',
  awaiting_payment: 'Choisissez comment payer',
  placed: 'Commande reçue',
  confirmed: 'Le restaurant a accepté',
  preparing: 'En préparation',
  ready: 'Votre commande est prête',
  courier_assigned: 'Un livreur arrive au restaurant',
  picked_up: 'Le livreur a votre commande',
  on_the_way: 'Le livreur est en route',
  delivered: 'Livrée',
  cancelled: 'Commande annulée',
  rejected: 'Le restaurant a refusé la commande',
  expired: 'Commande expirée',
};

describe('OrderTracker — l’étape en cours (FEAT-042)', () => {
  it('SPEC-042-01-SC01 — les 13 états : une icône dessinée, le titre en <h1>, aucun émoji', () => {
    for (const [status, title] of Object.entries(TITLES)) {
      const { container, unmount } = render(<OrderTracker status={status as OrderStatus} />);
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      const drawing = container.querySelector('svg');
      expect(drawing, status).not.toBeNull();
      expect(drawing?.getAttribute('aria-hidden')).toBe('true');
      expect(container.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
      unmount();
    }
  });

  it('SPEC-042-01-SC01 — la phrase de l’étape reste', () => {
    render(<OrderTracker status="on_the_way" />);
    expect(
      screen.getByText(/Préparez votre code de livraison : donnez-le au livreur à son arrivée\./),
    ).toBeInTheDocument();
  });

  it('SPEC-042-01-SC02 — la ligne des 5 étapes marque l’étape en cours', () => {
    const expected: Array<[OrderStatus, string]> = [
      ['confirmed', 'Acceptée'],
      ['on_the_way', 'En route'],
      ['delivered', 'Livrée'],
    ];
    for (const [status, current] of expected) {
      const { unmount } = render(<OrderTracker status={status} />);
      const steps = screen.getByRole('list', { name: 'Étapes de la commande' });
      expect(within(steps).getAllByRole('listitem')).toHaveLength(5);
      const marked = within(steps)
        .getAllByRole('listitem')
        .filter((li) => li.getAttribute('aria-current') === 'step');
      expect(marked.map((li) => li.textContent)).toEqual([current]);
      unmount();
    }
  });

  it('SPEC-042-01-SC02 — une commande annulée n’a pas de ligne', () => {
    render(<OrderTracker status="cancelled" />);
    expect(screen.queryByRole('list', { name: 'Étapes de la commande' })).toBeNull();
  });
});
