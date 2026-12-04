import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IconButton } from '../buttons/IconButton.js';
import { Icon } from './Icon.js';

describe('Icon', () => {
  it('SPEC-025-04-SC03 — décorative : aria-hidden et focusable=false ; le bouton garde son nom', () => {
    render(
      <button type="button">
        <Icon name="user" /> Compte
      </button>,
    );
    const svg = document.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(screen.getByRole('button', { name: 'Compte' })).toBeInTheDocument();
  });

  it('SPEC-025-04-SC04 — avec un libellé : role="img" et le nom accessible « Note »', () => {
    render(<Icon name="star" label="Note" />);
    const img = screen.getByRole('img', { name: 'Note' });
    expect(img).not.toHaveAttribute('aria-hidden');
  });

  it('SPEC-025-04-SC04 — un IconButton sans texte visible a pour nom sa prop label', () => {
    render(<IconButton label="Rechercher" icon={<Icon name="search" />} />);
    expect(screen.getByRole('button', { name: 'Rechercher' })).toBeInTheDocument();
  });

  it('dessine 20 px par défaut, 16 ou 24 sur demande, au trait de 1,75 et à la couleur du texte', () => {
    const { container, rerender } = render(<Icon name="house" />);
    const svg = () => container.querySelector('svg');
    expect(svg()).toHaveAttribute('width', '20');
    expect(svg()).toHaveAttribute('stroke-width', '1.75');
    expect(svg()).toHaveAttribute('stroke', 'currentColor');
    rerender(<Icon name="house" size={24} />);
    expect(svg()).toHaveAttribute('width', '24');
    rerender(<Icon name="house" size={16} />);
    expect(svg()).toHaveAttribute('height', '16');
  });
});
