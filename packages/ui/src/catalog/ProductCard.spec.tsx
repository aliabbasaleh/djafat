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
});
