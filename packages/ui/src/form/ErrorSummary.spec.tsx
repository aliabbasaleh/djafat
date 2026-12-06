import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ErrorSummary } from './ErrorSummary.js';

describe('SPEC-029-02 R5 — l’encadré « N points à corriger »', () => {
  it('une région nommée par son titre ; chaque message est un bouton qui mène au champ', async () => {
    const user = userEvent.setup();
    const onPhone = vi.fn();
    render(
      <ErrorSummary
        title="2 points à corriger"
        items={[
          { key: 'phone', message: 'Ce numéro est un fixe.', onSelect: onPhone },
          { key: 'email', message: 'Adresse e-mail invalide.', onSelect: vi.fn() },
        ]}
      />,
    );
    expect(screen.getByRole('region', { name: '2 points à corriger' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ce numéro est un fixe.' }));
    expect(onPhone).toHaveBeenCalledTimes(1);
  });

  it('sans problème, rien', () => {
    const { container } = render(<ErrorSummary title="0" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
