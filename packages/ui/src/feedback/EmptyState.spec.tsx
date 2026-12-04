import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon } from '../icons/Icon.js';
import { EmptyState } from './EmptyState.js';
import { ErrorState } from './ErrorState.js';

describe('EmptyState', () => {
  it("SPEC-025-04-SC07 — un écran qui passe encore un emoji (panier vide) s'affiche comme aujourd'hui", () => {
    render(<EmptyState icon="🛒" title="Votre panier est vide" />);
    expect(screen.getByText('🛒')).toBeInTheDocument();
    expect(screen.getByText('Votre panier est vide')).toBeInTheDocument();
  });

  it('SPEC-025-04-SC07 — sans icône, une loupe dessinée remplace « 🔍 »', () => {
    const { container } = render(<EmptyState title="Aucun résultat" />);
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(container.textContent).not.toContain('🔍');
  });

  it('accepte une icône dessinée passée par un écran', () => {
    const { container } = render(<EmptyState icon={<Icon name="shopping-bag" />} title="Vide" />);
    expect(container.querySelector('svg')).not.toBeNull();
  });
});

describe('ErrorState', () => {
  it('SPEC-025-04-SC01 — une icône dessinée remplace « 😕 »', () => {
    const { container } = render(<ErrorState />);
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(container.textContent).not.toContain('😕');
  });
});
