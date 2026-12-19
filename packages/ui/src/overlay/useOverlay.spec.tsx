import { useEffect, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Drawer } from './Drawer.js';
import { Modal } from './Modal.js';
import { Popover } from './Popover.js';

/** A parent that re-renders every tick with a new `onClose` — the console's clock and its list reads do this. */
function Ticking({ tick }: { readonly tick: number }) {
  return (
    <Modal open onClose={() => void tick} title="Refuser la commande">
      <label>
        Précisez la raison
        <textarea />
      </label>
    </Modal>
  );
}

describe('useOverlay (FEAT-032 review)', () => {
  it('an open dialog re-rendered with a new onClose keeps the focus in the field being typed in', async () => {
    const { rerender } = render(<Ticking tick={0} />);
    const field = screen.getByLabelText('Précisez la raison');
    await userEvent.click(field);
    await userEvent.keyboard('Plus de gaz');
    expect(field).toHaveFocus();
    rerender(<Ticking tick={1} />);
    rerender(<Ticking tick={2} />);
    expect(field).toHaveFocus();
    expect(field).toHaveValue('Plus de gaz');
  });

  it('the latest onClose is the one Escape calls', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <Modal open onClose={first} title="Question">
        <button type="button">Oui</button>
      </Modal>,
    );
    rerender(
      <Modal open onClose={second} title="Question">
        <button type="button">Oui</button>
      </Modal>,
    );
    await userEvent.keyboard('{Escape}');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('two dialogs open: Escape closes only the one on top, and the focus goes back into the first', async () => {
    const closeRefusal = vi.fn();
    function Stack() {
      const [reminder, setReminder] = useState(false);
      useEffect(() => {
        const id = setTimeout(() => setReminder(true), 0);
        return () => clearTimeout(id);
      }, []);
      return (
        <>
          <Drawer open onClose={closeRefusal} title="Refuser la commande" side="bottom">
            <button type="button">Plat épuisé</button>
          </Drawer>
          <Modal open={reminder} onClose={() => setReminder(false)} title="Toujours en pause">
            <button type="button">Rester en pause</button>
          </Modal>
        </>
      );
    }
    render(<Stack />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(screen.getByRole('dialog', { name: 'Toujours en pause' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Toujours en pause' })).not.toBeInTheDocument();
    expect(closeRefusal).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Refuser la commande' })).toContainElement(
      document.activeElement as HTMLElement,
    );
    await userEvent.keyboard('{Escape}');
    expect(closeRefusal).toHaveBeenCalledTimes(1);
  });

  it('FEAT-041 review #1 — a window opened from a popover: pressing in it does not close the popover, and its button runs', async () => {
    const user = userEvent.setup();
    const closePopover = vi.fn();
    const remove = vi.fn();
    function Stack() {
      const [asking, setAsking] = useState(false);
      return (
        <Popover
          open
          onClose={closePopover}
          label="Votre panier"
          trigger={<button type="button">Panier</button>}
        >
          <button type="button" onClick={() => setAsking(true)}>
            Retirer un Frites
          </button>
          <Modal open={asking} onClose={() => setAsking(false)} title="Retirer ce plat ?">
            <button
              type="button"
              onClick={() => {
                remove();
                setAsking(false);
              }}
            >
              Retirer
            </button>
          </Modal>
        </Popover>
      );
    }
    render(
      <>
        <Stack />
        <p>Ailleurs</p>
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Retirer un Frites' }));
    await user.click(screen.getByRole('button', { name: 'Retirer' }));
    expect(remove).toHaveBeenCalledTimes(1);
    expect(closePopover).not.toHaveBeenCalled();

    // Once the window is gone, a press outside closes the popover again.
    await user.click(screen.getByText('Ailleurs'));
    expect(closePopover).toHaveBeenCalledTimes(1);
  });
});
