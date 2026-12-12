import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Switch } from './Switch.js';

function Controlled({ tone }: { readonly tone?: 'brand' | 'success' }) {
  const [on, setOn] = useState(false);
  return (
    <Switch
      label="Disponible"
      checked={on}
      onChange={(e) => setOn(e.target.checked)}
      {...(tone ? { tone } : {})}
    />
  );
}

describe('Switch', () => {
  it('is a switch reachable by its label, and toggles on click', async () => {
    render(<Controlled />);
    const toggle = screen.getByRole('switch', { name: 'Disponible' });
    expect(toggle).not.toBeChecked();
    await userEvent.click(toggle);
    expect(toggle).toBeChecked();
  });

  it('FEAT-032 — tone « success » draws an open or available state in green; the brand colour otherwise', () => {
    const { container, rerender } = render(<Controlled tone="success" />);
    expect(container.querySelector('[data-tone]')).toHaveAttribute('data-tone', 'success');
    rerender(<Controlled />);
    expect(container.querySelector('[data-tone]')).toHaveAttribute('data-tone', 'brand');
  });

  it('an aria-label names it for screen readers while its words stay visible (« Disponible — Frites »)', () => {
    render(
      <Switch
        label="Épuisé"
        aria-label="Disponible — Frites"
        checked={false}
        onChange={() => {}}
      />,
    );
    expect(screen.getByRole('switch', { name: 'Disponible — Frites' })).not.toBeChecked();
    expect(screen.getByText('Épuisé')).toBeVisible();
  });
});
