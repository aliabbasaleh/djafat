import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Greeting } from './Greeting.js';

describe('Greeting', () => {
  it('SPEC-025-04-SC06 — le salut garde « 👋 »', () => {
    render(<Greeting name="Awa" message="Qu'est-ce qui vous ferait plaisir aujourd'hui ?" />);
    expect(screen.getByText('👋')).toBeInTheDocument();
    expect(screen.getByText(/Awa/)).toBeInTheDocument();
  });
});
