import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CodeInput } from './CodeInput.js';

const digits = (typed: string) => typed.replace(/\D/g, '').slice(0, 6);

function Harness({ onComplete }: { onComplete: (code: string) => void }) {
  const [code, setCode] = useState('');
  return (
    <CodeInput
      label="Code à 6 chiffres"
      value={code}
      onChange={(typed) => setCode(digits(typed))}
      onComplete={onComplete}
    />
  );
}

describe('SPEC-029-03 R1, R2 — le code en six cases sur un seul champ', () => {
  it('un seul champ nommé, numérique, `one-time-code` ; six cases décoratives qui montrent les chiffres', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness onComplete={vi.fn()} />);
    const field = screen.getByRole('textbox', { name: 'Code à 6 chiffres' });
    expect(field).toHaveAttribute('autocomplete', 'one-time-code');
    expect(field).toHaveAttribute('inputmode', 'numeric');
    await user.type(field, '482');
    const boxes = container.querySelectorAll('[aria-hidden="true"]');
    expect([...boxes].map((b) => b.textContent)).toEqual(['4', '8', '2', '', '', '']);
  });

  it('au sixième chiffre, `onComplete` une fois ; un code modifié repart au nouveau sixième chiffre', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    const field = screen.getByRole('textbox', { name: 'Code à 6 chiffres' });
    await user.type(field, '482915');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenLastCalledWith('482915');
    await user.type(field, '{Backspace}7');
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(onComplete).toHaveBeenLastCalledWith('482917');
  });

  it('coller « 482 915 » remplit les six cases', () => {
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);
    const field = screen.getByRole('textbox', { name: 'Code à 6 chiffres' });
    fireEvent.change(field, { target: { value: '482 915' } });
    expect(field).toHaveValue('482915');
    expect(onComplete).toHaveBeenCalledWith('482915');
  });

  it('un message : sous le champ, avec son icône, lié au champ', () => {
    render(
      <CodeInput label="Code à 6 chiffres" value="" onChange={vi.fn()} error="Code invalide." />,
    );
    const field = screen.getByRole('textbox', { name: 'Code à 6 chiffres' });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Code invalide.');
    expect(screen.getByRole('alert').querySelector('svg')).not.toBeNull();
  });
});
