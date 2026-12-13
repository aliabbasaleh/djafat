import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Select } from './Select.js';

// FEAT-035 (SPEC-035-01-SC07): a select says its error like an input — seen missing in Chrome.

describe('Select', () => {
  it('associates the visible label with the control', () => {
    render(
      <Select label="Opérateur">
        <option value="a">Airtel Money</option>
      </Select>,
    );
    expect(screen.getByLabelText('Opérateur')).toBeInTheDocument();
  });

  it('SPEC-035-01-SC07 — an error is announced as an alert, with its icon, and marks the field aria-invalid', () => {
    render(
      <Select label="Opérateur" error="Cet opérateur n’est pas actif sur DJAFAT." helpText="Aide">
        <option value="m">Moov Money</option>
      </Select>,
    );
    const select = screen.getByLabelText('Opérateur');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Cet opérateur n’est pas actif sur DJAFAT.');
    expect(alert.querySelector('svg')).not.toBeNull();
    expect(select.getAttribute('aria-describedby')).toBe(alert.id);
    expect(screen.queryByText('Aide')).toBeNull();
  });

  it('without an error: help text described, no aria-invalid', () => {
    render(
      <Select label="Opérateur" helpText="Le portefeuille qui a reçu l’argent.">
        <option value="a">Airtel Money</option>
      </Select>,
    );
    const select = screen.getByLabelText('Opérateur');
    expect(select).not.toHaveAttribute('aria-invalid');
    expect(
      document.getElementById(select.getAttribute('aria-describedby') ?? ''),
    ).toHaveTextContent('Le portefeuille qui a reçu l’argent.');
  });
});
