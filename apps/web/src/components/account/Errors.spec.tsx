// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { fakeApi, resetBrowser, resetFakeApi } from '@/test/fake-api';
import { LoginPanel } from './LoginPanel';
import { RegisterPanel } from './RegisterPanel';
import { field, fillAccount } from './signup-test-kit';

// Audit TEST-10 (plan F-70): like Helpers.spec and Steps.spec, these tests type through `userEvent` with no delay
// between keys (`delay: null`) — SPEC-029-02-SC07 timed out at 5.2 s on the hosted Windows runner (PR #58, 2026-12-13)
// with the default delay. The checks and vitest's 5 s limit are unchanged.

vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const FIXED = 'Ce numéro est un fixe : indiquez un numéro de portable (ex. 66 12 34 56).';

function renderCustomerSignup() {
  return render(
    <RegisterPanel
      onSignedIn={vi.fn()}
      onSignedUp={vi.fn()}
      onGoToLogin={vi.fn()}
      initialType="client"
      methods={null}
    />,
  );
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
});

describe('SPEC-029-02 — les erreurs pendant la saisie', () => {
  it('SPEC-029-02-SC01 — pendant la première saisie, aucun message', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.type(field.email(), 'abakar@gmial');
    expect(field.email()).toHaveFocus();
    expect(screen.queryByText('Adresse e-mail invalide.')).toBeNull();
    expect(field.email()).not.toHaveAttribute('aria-invalid');
  });

  it('SPEC-029-02-SC02 — en quittant le champ, le message avec son icône ; il disparaît à la touche qui corrige', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.type(field.phone(), '22510000');
    await user.tab();
    const message = await screen.findByText(FIXED);
    expect(message.closest('[role="alert"]')?.querySelector('svg')).not.toBeNull();
    expect(field.phone()).toHaveAttribute('aria-invalid', 'true');
    expect(field.phone().getAttribute('aria-describedby')).toContain(
      message.closest('[role="alert"]')!.getAttribute('id')!,
    );

    await user.clear(field.phone());
    await user.type(field.phone(), '66123456');
    expect(field.phone()).toHaveValue('66 12 34 56');
    expect(screen.queryByText(FIXED)).toBeNull();
    expect(field.phone()).not.toHaveAttribute('aria-invalid');
  });

  it('SPEC-029-02-SC03 — un champ vide traversé sans y taper ne montre rien', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.click(field.name());
    await user.tab();
    await user.tab();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('SPEC-029-02-SC04 — à l’envoi : « 4 points à corriger », focus sur le premier, un message mène à son champ', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.type(field.name(), 'Abakar Mahamat');
    await user.type(field.phone(), '22510000');
    await user.type(field.email(), 'abakar@gmial');
    await user.type(field.password(), 'abc');
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    const summary = await screen.findByRole('region', { name: '4 points à corriger' });
    expect(within(summary).getByRole('button', { name: FIXED })).toBeInTheDocument();
    expect(
      within(summary).getByRole('button', { name: 'Adresse e-mail invalide.' }),
    ).toBeInTheDocument();
    expect(
      within(summary).getByRole('button', { name: 'Au moins 8 caractères.' }),
    ).toBeInTheDocument();
    expect(
      within(summary).getByRole('button', { name: 'Les mots de passe ne correspondent pas.' }),
    ).toBeInTheDocument();
    expect(fakeApi.auth.register).not.toHaveBeenCalled();
    await waitFor(() => expect(field.phone()).toHaveFocus());

    await user.click(within(summary).getByRole('button', { name: 'Adresse e-mail invalide.' }));
    await waitFor(() => expect(field.email()).toHaveFocus());
  });

  it('SPEC-029-02-SC05 — connexion : l’e-mail mal écrit arrête l’envoi, sans encadré', async () => {
    const user = userEvent.setup({ delay: null });
    render(<LoginPanel methods={null} onSignedIn={vi.fn()} />);
    await user.type(screen.getByRole('textbox', { name: 'E-mail' }), 'abakar');
    await user.type(screen.getByLabelText('Mot de passe'), 'x');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByText('Adresse e-mail invalide.')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveFocus());
    expect(fakeApi.auth.passwordLogin).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: /à corriger/ })).toBeNull();
  });

  it('SPEC-029-02-SC06 — la confirmation suit le mot de passe', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.type(field.password(), 'moursal-2026');
    await user.type(field.confirm(), 'x');
    await user.tab();
    expect(await screen.findByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    await user.clear(field.password());
    await user.type(field.password(), 'x');
    expect(screen.queryByText('Les mots de passe ne correspondent pas.')).toBeNull();
  });

  it('SPEC-029-02-SC07 — une erreur du serveur va sous son champ et disparaît quand on le modifie', async () => {
    const user = userEvent.setup({ delay: null });
    fakeApi.auth.register.mockRejectedValue(
      new ApiClientError({ status: 409, code: 'EMAIL_ALREADY_USED', message: 'taken' }),
    );
    renderCustomerSignup();
    await fillAccount(user);
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    const message = await screen.findByText(
      'Cette adresse e-mail a déjà un compte : connectez-vous.',
    );
    expect(field.email().getAttribute('aria-describedby')).toContain(
      message.closest('[role="alert"]')!.getAttribute('id')!,
    );
    await user.type(field.email(), 'x');
    expect(
      screen.queryByText('Cette adresse e-mail a déjà un compte : connectez-vous.'),
    ).toBeNull();
  });
});
