import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput.js';

describe('SPEC-029-03 R6–R8 — le champ du mot de passe', () => {
  it('SPEC-029-03-SC06 — « Majuscules activées » pendant la frappe, puis l’œil rend le mot de passe lisible', async () => {
    const user = userEvent.setup();
    render(<PasswordInput label="Mot de passe" value="" onChange={vi.fn()} />);
    const field = screen.getByLabelText('Mot de passe');
    expect(field).toHaveAttribute('type', 'password');
    expect(screen.queryByText('Majuscules activées')).toBeNull();

    fireEvent.keyDown(field, { key: 'A', modifierCapsLock: true });
    expect(screen.getByText('Majuscules activées')).toBeInTheDocument();
    fireEvent.blur(field);
    expect(screen.queryByText('Majuscules activées')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Afficher : Mot de passe' }));
    expect(field).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Masquer : Mot de passe' })).toBeInTheDocument();
  });

  it('SPEC-029-03 R6 — les règles, cochées en vert ou grises, disent leur état ; aucune n’est rouge', () => {
    render(
      <PasswordInput
        label="Mot de passe"
        value="abakarmahamat1"
        onChange={vi.fn()}
        checklist={[
          { id: 'length', label: 'Au moins 8 caractères', met: true },
          { id: 'personal', label: 'Ni votre nom, ni votre e-mail, ni votre numéro', met: false },
        ]}
      />,
    );
    const rules = screen.getAllByRole('listitem');
    expect(rules[0]).toHaveTextContent('Au moins 8 caractères : fait');
    expect(rules[1]).toHaveTextContent('Ni votre nom, ni votre e-mail, ni votre numéro : à faire');
    expect(screen.queryByRole('alert')).toBeNull();
    const field = screen.getByLabelText('Mot de passe');
    expect(field.getAttribute('aria-describedby')).toContain(
      rules[0]!.closest('ul')!.getAttribute('id')!,
    );
  });

  it('SPEC-055-01-SC05 — « Mot de passe oublié ? » vient après le champ pour le clavier', () => {
    const onClick = vi.fn();
    render(
      <PasswordInput label="Mot de passe" forgot={{ label: 'Mot de passe oublié ?', onClick }} />,
    );
    const field = screen.getByLabelText('Mot de passe');
    const forgot = screen.getByRole('button', { name: 'Mot de passe oublié ?' });
    expect(field.compareDocumentPosition(forgot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(forgot);
    expect(onClick).toHaveBeenCalledOnce();
  });
});
