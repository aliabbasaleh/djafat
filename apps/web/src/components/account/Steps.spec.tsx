// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { fakeApi, resetBrowser, resetFakeApi } from '@/test/fake-api';
import { RegisterPanel } from './RegisterPanel';
import { SIGNED_IN, field, fillAccount } from './signup-test-kit';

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
  it('SPEC-029-04-SC01 — trois cartes avec une icône dessinée, sans compteur', () => {
    renderSignup(null);
    for (const name of ['Client', 'Livreur', 'Restaurant']) {
      const card = screen.getByRole('button', { name: new RegExp(name) });
      expect(card.querySelector('svg')).not.toBeNull();
    }
    expect(screen.queryByText(/Étape/)).toBeNull();
  });

  it('SPEC-029-04-SC02 — livreur : « Étape 2 sur 3 », « Continuer » vérifie l’étape 2 seulement, puis « Étape 3 sur 3 »', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup('livreur');
    expect(screen.getByText('Étape 2 sur 3 · Livreur')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Étape 2 sur 3' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vous' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Véhicule' })).toBeNull();

    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByText('Étape 3 sur 3 · Livreur')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Votre activité' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Véhicule' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date de naissance')).toBeInTheDocument();
    expect(fakeApi.auth.register).not.toHaveBeenCalled();
  });

  it('SPEC-029-04-SC03 — « Retour » garde ce qui a été saisi, mots de passe compris', async () => {
    const user = userEvent.setup({ delay: null });
    renderSignup('livreur');
    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Étape 3 sur 3 · Livreur');
    await user.click(screen.getByRole('button', { name: 'Retour' }));
    expect(await screen.findByText('Étape 2 sur 3 · Livreur')).toBeInTheDocument();
    expect(field.name()).toHaveValue('Abakar Mahamat');
    expect(field.phone()).toHaveValue('66 12 34 56');
    expect(field.email()).toHaveValue('abakar@gmail.com');
    expect(field.password()).toHaveValue('Moursal-2026!');
    expect(field.confirm()).toHaveValue('Moursal-2026!');
  });

  it('SPEC-029-04-SC04 — numéro déjà utilisé : retour à l’étape 2, le message sous le numéro', async () => {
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

    expect(await screen.findByText('Étape 2 sur 3 · Restaurant')).toBeInTheDocument();
    expect(
      screen.getByText(
        "Ce numéro a déjà un compte. Connectez-vous avec ce numéro ou avec l'e-mail de ce compte.",
      ),
    ).toBeInTheDocument();
    expect(field.phone()).toHaveAttribute('aria-invalid', 'true');
  });

  it('SPEC-029-04-SC05 — client : un seul formulaire, sans compteur', () => {
    renderSignup('client');
    expect(screen.getByRole('heading', { name: 'Client' })).toBeInTheDocument();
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
