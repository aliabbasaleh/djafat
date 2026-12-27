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

function renderSignup(initialType: string | null, onSignedIn = vi.fn()) {
  render(
    <RegisterPanel
      onSignedIn={onSignedIn}
      onSignedUp={vi.fn()}
      onGoToLogin={vi.fn()}
      initialType={initialType}
      methods={null}
    />,
  );
  return onSignedIn;
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  fakeApi.auth.neighbourhoods.mockResolvedValue({
    neighbourhoods: [{ id: 'n-moursal', name: 'Moursal' }],
  });
});

describe('SPEC-029-04 — l’inscription en étapes', () => {
  // FEAT-045 (SPEC-045-01 v2, Q25): the site no longer asks which account — the three cards went.
  it('SPEC-029-04-SC01, SPEC-045-01-SC03 — « Créer un compte » : le formulaire du client tout de suite ; ni cartes, ni « Changer de type », ni compteur', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup(null);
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

  it('SPEC-045-01-SC03 — une adresse d’un autre type (« ?inscription=client », inconnu) : le formulaire du client', () => {
    for (const asked of ['client', 'admin']) {
      const { unmount } = render(
        <RegisterPanel
          onSignedIn={vi.fn()}
          onSignedUp={vi.fn()}
          onGoToLogin={vi.fn()}
          initialType={asked}
          methods={null}
        />,
      );
      expect(field.name()).toBeInTheDocument();
      expect(screen.queryByText(/Étape/)).toBeNull();
      expect(screen.queryByText('Quel compte voulez-vous créer ?')).toBeNull();
      unmount();
    }
  });

  // SPEC-029-04 v5, SPEC-045-01 v4 (FEAT-046): the courier's form left the site for the courier
  // app (SPEC-046-01); the restaurant's two steps, from the console's link, are these.
  it('SPEC-029-04-SC02, SPEC-045-01-SC04 — restaurant (le lien de la console) : « Étape 1 sur 2 », sans « Changer de type » ; « Continuer » vérifie l’étape 1 seulement, puis « Étape 2 sur 2 »', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup('restaurant');
    expect(screen.getByText('Étape 1 sur 2 · Restaurant')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Étape 1 sur 2' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vous' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Nom du restaurant' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Changer de type/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retour' })).toBeNull();

    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByText('Étape 2 sur 2 · Restaurant')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Étape 2 sur 2' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Votre restaurant' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Nom du restaurant' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: "Quartier (N'Djamena)" })).toBeInTheDocument();
    expect(fakeApi.auth.register).not.toHaveBeenCalled();
    // SPEC-029-04 R3 (verification of the FEAT-045 corrections): the step's title takes the focus.
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Votre restaurant' })).toHaveFocus(),
    );
  });

  it('SPEC-046-03-SC01 — l’ancien lien de l’application livreur (« ?inscription=livreur ») : le formulaire du client', () => {
    renderSignup('livreur');
    expect(field.name()).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer mon compte' })).toBeInTheDocument();
    expect(screen.queryByText(/Étape|Livreur/)).toBeNull();
    expect(screen.queryByRole('group', { name: 'Véhicule' })).toBeNull();
  });

  it('SPEC-029-04-SC03 — « Retour » garde ce qui a été saisi, mots de passe compris', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup('restaurant');
    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Étape 2 sur 2 · Restaurant');
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    expect(await screen.findByText('Étape 1 sur 2 · Restaurant')).toBeInTheDocument();
    expect(field.name()).toHaveValue('Abakar Mahamat');
    expect(field.phone()).toHaveValue('66 12 34 56');
    expect(field.email()).toHaveValue('abakar@gmail.com');
    expect(field.password()).toHaveValue('Moursal-2026!');
    expect(field.confirm()).toHaveValue('Moursal-2026!');
    // SPEC-029-04 UI: « Retour » has gone with its step — the focus is on « Vous ».
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Vous' })).toHaveFocus());
  });

  it('SPEC-029-04 R3, R4 (UI et accessibilité) — restaurant : « Continuer » met le focus sur « Votre restaurant », « Retour » sur « Vous »', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup('restaurant');
    setAccount();
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Votre restaurant' })).toHaveFocus(),
    );
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Vous' })).toHaveFocus());
  });

  it('SPEC-029-04-SC04 — numéro déjà utilisé : retour à l’étape 1, le message sous le numéro, le focus dessus', async () => {
    const user = userEvent.setup({ delay: null });
    fakeApi.auth.register.mockRejectedValue(
      new ApiClientError({ status: 409, code: 'PHONE_ALREADY_USED', message: 'taken' }),
    );
    renderSignup('restaurant');
    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByRole('heading', { name: 'Votre restaurant' })).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Nom du restaurant' }), 'Chez Hawa');
    const quartier = screen.getByRole('combobox', { name: "Quartier (N'Djamena)" });
    await waitFor(() =>
      expect(within(quartier).getByRole('option', { name: 'Moursal' })).toBeInTheDocument(),
    );
    await user.selectOptions(quartier, 'n-moursal');
    await user.click(
      screen.getByRole('checkbox', { name: "J'accepte les conditions d'utilisation" }),
    );
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    expect(await screen.findByText('Étape 1 sur 2 · Restaurant')).toBeInTheDocument();
    expect(
      screen.getByText(
        "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
      ),
    ).toBeInTheDocument();
    expect(field.phone()).toHaveAttribute('aria-invalid', 'true');
    // SPEC-029-04 R5 (review FEAT-045 S6): the refused field takes the focus, not the step's title.
    await waitFor(() => expect(field.phone()).toHaveFocus());
    expect(screen.getByRole('heading', { name: 'Vous' })).not.toHaveFocus();
    // SPEC-045-01 UI v3, SPEC-029-02 R7: left without a change, its message and « Se connecter » stay.
    await user.tab();
    expect(screen.getByRole('button', { name: 'Se connecter' })).toHaveFocus();
    expect(
      screen.getByText(
        "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
      ),
    ).toBeInTheDocument();
  });

  // Review FEAT-045 S6: with the focus on the refused number, leaving it must not drop the server's
  // message — nor « Se connecter » under it, the way SPEC-022-08 R4 offers. On the customer's form,
  // where the refusal leaves the focus on the number too (SPEC-029-04-SC04 covers the steps).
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
        initialType={null}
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

  // Review FEAT-045 S5: the bar says its step as its value too, not as a bare number.
  it('SPEC-045-01 (UI et accessibilité) — la barre d’avancement se lit « Étape 1 sur 2 », puis « Étape 2 sur 2 »', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup('restaurant');
    expect(screen.getByRole('progressbar', { name: 'Étape 1 sur 2' })).toHaveAttribute(
      'aria-valuetext',
      'Étape 1 sur 2',
    );
    setAccount();
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByRole('progressbar', { name: 'Étape 2 sur 2' })).toHaveAttribute(
      'aria-valuetext',
      'Étape 2 sur 2',
    );
  });

  it('SPEC-029-04-SC05 — client : un seul formulaire, sans compteur ni titre de type', () => {
    renderSignup('client');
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
    const onSignedIn = renderSignup('client');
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
