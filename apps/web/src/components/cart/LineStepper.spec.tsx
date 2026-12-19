// @vitest-environment jsdom
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LineStepper } from './LineStepper';

/** One line of the cart shown twice, as on a computer: the menu's counter and the cart column's. */
function TwoSteppers({ start }: { readonly start: number }) {
  const [quantity, setQuantity] = useState(start);
  const props = {
    name: 'Frites',
    quantity,
    onMinus: () => setQuantity((q) => q - 1),
    onPlus: () => setQuantity((q) => q + 1),
  };
  return (
    <>
      <section aria-label="Menu">
        <LineStepper {...props} />
      </section>
      <section aria-label="Colonne">
        <LineStepper {...props} />
      </section>
    </>
  );
}

const liveRegions = () =>
  Array.from(document.querySelectorAll('[aria-live="polite"]')).map((node) => node.textContent);

describe('LineStepper — « − N + » d’un plat (SPEC-041-02 point 1, « Erreurs »)', () => {
  it('le nombre est dit une seule fois, par le compteur touché, pas aussi par la colonne (revue FEAT-041 #10)', async () => {
    const user = userEvent.setup();
    render(<TwoSteppers start={2} />);
    expect(liveRegions()).toEqual([]);
    const menu = screen.getByRole('region', { name: 'Menu' });
    await user.click(within(menu).getByRole('button', { name: 'Ajouter un Frites' }));
    expect(liveRegions()).toEqual(['3Frites, 3 dans le panier']);
  });

  it('à 99, « + » est grisé et « 99 au plus » est dit, pas seulement au survol (revue FEAT-041 #9)', async () => {
    const user = userEvent.setup();
    render(<TwoSteppers start={98} />);
    const menu = screen.getByRole('region', { name: 'Menu' });
    const plus = within(menu).getByRole('button', { name: 'Ajouter un Frites' });
    await user.click(plus);
    expect(plus).toBeDisabled();
    expect(liveRegions()).toEqual(['99Frites, 99 dans le panier, 99 au plus']);
  });
});
