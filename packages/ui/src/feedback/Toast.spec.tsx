import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast, type ToastOptions } from './Toast.js';

/** A page that shows a message when its button is touched. */
function Trigger({ message, options }: { message: string; options?: ToastOptions }) {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show(message, options)}>
      montrer {message}
    </button>
  );
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // FEAT-041: « Ajouté au panier » carries « Annuler »; touching it runs the action and closes the message.
  it('SPEC-041-02-SC08 — the action runs once and closes the message', () => {
    const onAction = vi.fn();
    render(
      <ToastProvider>
        <Trigger
          message="Ajouté au panier"
          options={{ durationMs: 5000, action: { label: 'Annuler', onAction } }}
        />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'montrer Ajouté au panier' }));
    expect(screen.getByRole('status')).toHaveTextContent('Ajouté au panier');

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('SPEC-041-02-SC08 — without a touch, the message leaves after its time', () => {
    render(
      <ToastProvider>
        <Trigger message="Ajouté au panier" options={{ durationMs: 5000 }} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'montrer Ajouté au panier' }));
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  // SPEC-041-02 « UI et accessibilité »: 5 s, extended while the pointer or the focus is on it.
  it('SPEC-041-02-SC08 — the message stays while the pointer is on it, then gets its full time again', () => {
    render(
      <ToastProvider>
        <Trigger message="Ajouté au panier" options={{ durationMs: 5000 }} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'montrer Ajouté au panier' }));
    const toast = screen.getByRole('status');
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(20000);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    fireEvent.mouseLeave(toast);
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  // FEAT-041-Q26: one « Ajouté » at a time — the last add replaces the previous message.
  it('FEAT-041 — a message with the same key replaces the one on screen (one at a time, Q26)', () => {
    render(
      <ToastProvider>
        <Trigger message="Ajouté au panier" options={{ key: 'cart' }} />
        <Trigger message="Panier vidé" options={{ key: 'cart' }} />
        <Trigger message="Autre chose" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'montrer Ajouté au panier' }));
    fireEvent.click(screen.getByRole('button', { name: 'montrer Panier vidé' }));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Panier vidé');

    fireEvent.click(screen.getByRole('button', { name: 'montrer Autre chose' }));
    expect(screen.getAllByRole('status')).toHaveLength(2);
  });

  it('FEAT-041 — a message without action has no button (after « Vider et ajouter »)', () => {
    render(
      <ToastProvider>
        <Trigger message="Ajouté au panier" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'montrer Ajouté au panier' }));
    expect(screen.getByRole('status')).toHaveTextContent('Ajouté au panier');
    expect(screen.queryByRole('button', { name: 'Annuler' })).not.toBeInTheDocument();
  });

  it('useToast outside the provider throws', () => {
    function Lonely() {
      useToast();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Lonely />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});
