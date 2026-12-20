// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignupDone } from './SignupDone';

/** FEAT-042 (SPEC-042-04-SC03): the end of a courier's or a restaurant's sign-up, drawn check only. */

vi.mock('@/lib/api', () => ({ appUrl: () => null }));

const EMOJI = /\p{Extended_Pictographic}/u;

describe('SignupDone — la fin de l’inscription, sans émoji (FEAT-042)', () => {
  it('SPEC-042-04-SC03 — « Compte livreur créé », puis « Compte restaurant créé » : titres sans ✅', () => {
    for (const [type, title] of [
      ['courier', 'Compte livreur créé'],
      ['restaurant', 'Compte restaurant créé'],
    ] as const) {
      const { container, unmount } = render(
        <SignupDone type={type} restaurantName="Chez Fatimé" />,
      );
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(title);
      expect(container.textContent).not.toMatch(EMOJI);
      unmount();
    }
  });
});
