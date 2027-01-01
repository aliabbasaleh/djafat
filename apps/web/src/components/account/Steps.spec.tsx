// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { fakeApi, resetBrowser, resetFakeApi } from '@/test/fake-api';
import { RegisterPanel } from './RegisterPanel';
import { SIGNED_IN, field, fillAccount, setAccount } from './signup-test-kit';

/**
 * Audit TEST-10 (FEAT-034, SPEC-034-06 R3): these tests type whole forms through `userEvent`; with
 * its default 0 ms delay between keys they took 4.4 to 5.3 s on the hosted Windows runner, against
 * vitest's 5 s. They type without any delay now (`delay: null`); the checks and the limit are
 * unchanged.
 */
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

function renderSignup(onSignedIn = vi.fn()) {
  render(
    <RegisterPanel
      onSignedIn={onSignedIn}
      onSignedUp={vi.fn()}
      onGoToLogin={vi.fn()}
      methods={null}
    />,
  );
  return onSignedIn;
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
});

// FEAT-048 (SPEC-048-03): the restaurant's two steps left the site for its console, with their tests
// (scripts/e2e/browser/restaurant-signup.spec.mjs, apps/restaurant/src/lib/signup.spec.ts).
describe('SPEC-029-04 — l’inscription d’un client', () => {
  // FEAT-045 (SPEC-045-01 v2, Q25): the site no longer asks which account — the three cards went.
  it('SPEC-029-04-SC01, SPEC-045-01-SC03 — « Créer un compte » : le formulaire du client tout de suite ; ni cartes, ni « Changer de type », ni compteur', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup();
    expect(screen.queryByText('Quel compte voulez-vous créer ?')).toBeNull();
    for (const name of ['Client', 'Livreur', 'Restaurant']) {
      expect(screen.queryByRole('button', { name: new RegExp(name) })).toBeNull();
    }
    expect(screen.queryByRole('button', { name: /Changer de type/ })).toBeNull();
    expect(screen.queryByText(/Étape/)).toBeNull();

    // The customer's request of FEAT-020: no account type in it (SPEC-022-01-SC03).
    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    await waitFor(() =>
      expect(fakeApi.auth.register).toHaveBeenCalledWith({
        fullName: 'Abakar Mahamat',
        phone: '66 12 34 56',
        email: 'abakar@gmail.com',
        password: 'Moursal-2026!',
      }),
    );
  });

  // Review FEAT-045 S6: with the focus on the refused number, leaving it must not drop the server's
  // message — nor « Se connecter » under it, the way SPEC-022-08 R4 offers. SPEC-029-04-SC04.
  it('SPEC-045-01 (UI et accessibilité), SPEC-029-02 R7 — le numéro refusé, quitté sans le changer : le message et « Se connecter » restent', async () => {
    const user = userEvent.setup({ delay: null });
    fakeApi.auth.register.mockRejectedValue(
      new ApiClientError({ status: 409, code: 'PHONE_ALREADY_USED', message: 'taken' }),
    );
    const onGoToLogin = vi.fn();
    render(
      <RegisterPanel
        onSignedIn={vi.fn()}
        onSignedUp={vi.fn()}
        onGoToLogin={onGoToLogin}
        methods={null}
      />,
    );
    setAccount();
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    await waitFor(() => expect(field.phone()).toHaveFocus());
    await user.tab();
    const signIn = screen.getByRole('button', { name: 'Se connecter' });
    expect(signIn).toHaveFocus();
    expect(
      screen.getByText(
        "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
      ),
    ).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(onGoToLogin).toHaveBeenCalledTimes(1);
  });

  it('SPEC-029-04-SC05 — client : un seul formulaire, sans compteur ni titre de type', () => {
    renderSignup();
    // FEAT-045 (SPEC-029-04 v3): the tab « Créer un compte » titles it, as in FEAT-020.
    expect(screen.queryByRole('heading')).toBeNull();
    expect(field.name()).toBeInTheDocument();
    expect(field.confirm()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer mon compte' })).toBeInTheDocument();
    expect(screen.queryByText(/Étape/)).toBeNull();
  });

  it('SPEC-029-04-SC06 — client : « Compte créé » avec la coche, puis la page demandée', async () => {
    const user = userEvent.setup({ delay: null });
    fakeApi.auth.verifyRegistration.mockResolvedValue(SIGNED_IN);
    const onSignedIn = renderSignup();
    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    const code = await screen.findByRole('textbox', { name: 'Code à 6 chiffres' });
    fireEvent.change(code, { target: { value: '482915' } });

    const created = await screen.findByText('Compte créé');
    expect(created.closest('[role="status"]')).not.toBeNull();
    expect(created.closest('[role="status"]')?.querySelector('svg')).not.toBeNull();
    expect(onSignedIn).not.toHaveBeenCalled();
    await waitFor(() => expect(onSignedIn).toHaveBeenCalledWith(SIGNED_IN), { timeout: 2000 });
  });
});

describe('SPEC-051-11 — accepter les conditions en créant un compte', () => {
  it('SPEC-051-11-SC01 — juste sous « Créer mon compte » : la phrase, et les deux textes dans un autre onglet', () => {
    renderSignup();
    const line = screen.getByText(/^En créant votre compte, vous acceptez les/);
    expect(line.textContent?.replace(/\s/g, ' ')).toBe(
      'En créant votre compte, vous acceptez les Conditions d’utilisation. À lire aussi : Confidentialité.',
    );
    expect(screen.getByRole('button', { name: 'Créer mon compte' }).nextElementSibling).toBe(line);
    for (const [name, href] of [
      ['Conditions d’utilisation (nouvel onglet)', '/conditions'],
      ['Confidentialité (nouvel onglet)', '/confidentialite'],
    ] as const) {
      const link = within(line).getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
    }
  });
});
