import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProductCard } from './ProductCard.js';

describe('ProductCard', () => {
  // FEAT-037 (F-72): on a restaurant's page the category is an h2; the dish under it was an h4
  // (Lighthouse « heading-order »: a screen reader's list of headings skipped a level).
  it('SPEC-037-03-SC03 — the dish name is a level-3 heading, in a row and in a card', () => {
    const { unmount } = render(
      <ProductCard
        href="/restaurants/chez-fatime/products/1"
        name="Frites"
        priceLabel="1 500 FCFA"
      />,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Frites' })).toBeInTheDocument();
    unmount();

    render(
      <ProductCard
        layout="grid"
        href="/restaurants/chez-fatime/products/2"
        name="Poulet braisé"
        priceLabel="4 000 FCFA"
      />,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Poulet braisé' })).toBeInTheDocument();
  });

  // FEAT-041 (SPEC-041-02): the menu's « + » sits beside the card's link, never inside it.
  it('FEAT-041 — an action is rendered next to the link, not inside it (the menu’s « + »)', () => {
    render(
      <ProductCard
        href="/restaurants/chez-fatime/products/1"
        name="Frites"
        priceLabel="1 500 FCFA"
        className="extra"
        action={<button type="button">Ajouter Frites</button>}
      />,
    );
    const link = screen.getByRole('link');
    const button = screen.getByRole('button', { name: 'Ajouter Frites' });
    expect(link).not.toContainElement(button);
    expect(link.parentElement).toContainElement(button);
    expect(link.parentElement).toHaveClass('extra');
    expect(link).not.toHaveClass('extra');
  });

  it('FEAT-041 — without an action, the card is the link alone, as before', () => {
    const { container } = render(
      <ProductCard
        href="/restaurants/chez-fatime/products/1"
        name="Frites"
        priceLabel="1 500 FCFA"
        isAvailable={false}
        className="extra"
      />,
    );
    expect(container.firstElementChild?.tagName).toBe('A');
    expect(container.firstElementChild).toHaveClass('extra');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Indisponible pour le moment')).toBeInTheDocument();
  });
});
