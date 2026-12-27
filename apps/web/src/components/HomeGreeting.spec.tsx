// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSession } from '@/lib/auth-storage';
import { HomeGreeting } from './HomeGreeting';

const MESSAGE = "Qu'est-ce qui vous ferait plaisir aujourd'hui ?";

function signIn(): void {
  setSession({
    access: 'access-token',
    refresh: 'refresh-token',
    user: { id: 'u-1', phone: '+23566000001', fullName: 'Client Test', roles: ['customer'] },
  });
}

/** The greeting as the server sends it (no session there), in a node of the page. */
function serverRendered(): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = renderToString(<HomeGreeting />);
  document.body.append(host);
  return host;
}

afterEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = '';
});

describe('SPEC-043-01 v2 point 6 — la place du salut', () => {
  it('SPEC-043-01-SC06 — tel que le serveur l’envoie : une place cachée aux lecteurs d’écran, la phrase du salut, aucun nom', () => {
    signIn();

    const host = serverRendered();

    const place = host.firstElementChild;
    expect(place).not.toBeNull();
    expect(place).toHaveAttribute('aria-hidden', 'true');
    // The same sentence, so that the place wraps as the greeting will.
    expect(host).toHaveTextContent(MESSAGE);
    expect(host).not.toHaveTextContent('Client Test');
  });

  it('SPEC-043-01-SC06 — la session lue : « Bonjour, Client Test » prend la place, sans erreur d’hydratation', async () => {
    signIn();
    const host = serverRendered();
    const onRecoverableError = vi.fn();

    await act(async () => {
      hydrateRoot(host, <HomeGreeting />, { onRecoverableError });
      await Promise.resolve();
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(screen.getByText(/Client Test/)).toBeInTheDocument();
    // The place is gone: the sentence is there once, readable.
    expect(screen.getAllByText(MESSAGE)).toHaveLength(1);
    expect(host.firstElementChild).not.toHaveAttribute('aria-hidden');
  });

  it('SPEC-043-01-SC06 — un visiteur : ni salut ni place', () => {
    const { container } = render(<HomeGreeting />);

    expect(container).toBeEmptyDOMElement();
  });
});
