import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdaptiveDialog } from './AdaptiveDialog.js';

function setWidth(wide: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: wide && query === '(min-width: 905px)',
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  // @ts-expect-error -- jsdom has no matchMedia: put it back as it was
  delete window.matchMedia;
});

function dialog(onClose = vi.fn()) {
  render(
    <AdaptiveDialog
      open
      onClose={onClose}
      title="Refuser la commande DJF-815AF87854 ?"
      footer={<button type="button">Refuser la commande</button>}
    >
      <p>Choisissez la raison du refus.</p>
    </AdaptiveDialog>,
  );
  return onClose;
}

describe('AdaptiveDialog (FEAT-032, SPEC-032-03 R1)', () => {
  it('SPEC-032-03-SC05 — sous 905 px, une fenêtre par le bas, nommée par son titre, ses boutons en bas', () => {
    setWidth(false);
    dialog();
    const box = screen.getByRole('dialog', { name: 'Refuser la commande DJF-815AF87854 ?' });
    expect(box).toHaveAttribute('aria-modal', 'true');
    expect(box.closest('[class*="bottom"]')).not.toBeNull();
    expect(screen.getByText('Choisissez la raison du refus.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refuser la commande' })).toBeInTheDocument();
  });

  it('SPEC-032-03-SC05 — dès 905 px, centrée (la fenêtre du kit), sans panneau par le bas', () => {
    setWidth(true);
    dialog();
    const box = screen.getByRole('dialog', { name: 'Refuser la commande DJF-815AF87854 ?' });
    expect(box.closest('[class*="bottom"]')).toBeNull();
    expect(box.closest('[class*="modalBackdrop"]')).not.toBeNull();
  });

  it('SPEC-032-03-SC05 — Échap ferme, sans rien envoyer', async () => {
    setWidth(false);
    const onClose = dialog();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

/** « Refuser » opens the dialog; its buttons close it. */
function Opener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Refuser
      </button>
      <AdaptiveDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Refuser la commande DJF-815AF87854 ?"
        footer={
          <button type="button" onClick={() => setOpen(false)}>
            Annuler
          </button>
        }
      >
        <p>Choisissez la raison du refus.</p>
      </AdaptiveDialog>
    </>
  );
}

describe('AdaptiveDialog — le focus (SPEC-032-03 « UI et accessibilité »)', () => {
  for (const wide of [false, true]) {
    const where = wide ? 'dès 905 px (centrée)' : 'sous 905 px (par le bas)';
    it(`${where} : le focus va dans la fenêtre à l’ouverture et revient à « Refuser » à la fermeture, par Échap comme par « Annuler »`, async () => {
      setWidth(wide);
      render(<Opener />);
      const opener = screen.getByRole('button', { name: 'Refuser' });
      await userEvent.click(opener);
      const box = await screen.findByRole('dialog', {
        name: 'Refuser la commande DJF-815AF87854 ?',
      });
      expect(box).toContainElement(document.activeElement as HTMLElement);
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();

      await userEvent.click(opener);
      await userEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
    });
  }
});
