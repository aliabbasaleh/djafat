// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignupDone } from './SignupDone';

/**
 * FEAT-042 (SPEC-042-04-SC03): the end of a restaurant's sign-up, drawn check only. FEAT-046
 * (SPEC-042-04 v2, SPEC-046-03 R4): the courier's variant left the site — the courier app has its
 * own « Compte livreur créé » (SPEC-046-01 R5).
 */

vi.mock('@/lib/api', () => ({ appUrl: () => null }));

const EMOJI = /\p{Extended_Pictographic}/u;

describe('SignupDone — la fin de l’inscription, sans émoji (FEAT-042)', () => {
  it('SPEC-042-04-SC03 — « Compte restaurant créé » : un titre sans ✅', () => {
    const { container } = render(<SignupDone restaurantName="Chez Fatimé" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Compte restaurant créé');
    expect(container.textContent).not.toMatch(EMOJI);
  });

  it('SPEC-046-03 R4 — rien du livreur', () => {
    const { container } = render(<SignupDone restaurantName="Chez Fatimé" />);
    expect(container.textContent).not.toMatch(/livreur/i);
  });
});
