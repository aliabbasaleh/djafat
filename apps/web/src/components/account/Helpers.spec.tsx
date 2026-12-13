// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, resetBrowser, resetFakeApi } from '@/test/fake-api';
import { LoginPanel } from './LoginPanel';
import { RegisterPanel } from './RegisterPanel';
import { field, fillAccount } from './signup-test-kit';

/**
 * Audit TEST-10 (FEAT-034, SPEC-034-06 R3): these tests type whole forms through `userEvent`; with
 * its default 0 ms delay between keys they took 4.4 to 5.3 s on the hosted Windows runner, against
 * vitest's 5 s. They type without any delay now (`delay: null`); the checks and the limit are
 * unchanged.
 */
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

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

async function reachTheCode(user: ReturnType<typeof userEvent.setup>) {
  renderCustomerSignup();
  await fillAccount(user);
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
  return screen.findByRole('textbox', { name: 'Code à 6 chiffres' });
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
});

describe('SPEC-029-03 — les aides à la saisie', () => {
  it('SPEC-029-03-SC01 — six cases sur un seul champ ; le code part au sixième chiffre, sans clic', async () => {
    const user = userEvent.setup({ delay: null });
    const code = await reachTheCode(user);
    expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    expect(code).toHaveAttribute('inputmode', 'numeric');
    await user.type(code, '48291');
    expect(fakeApi.auth.verifyRegistration).not.toHaveBeenCalled();
    await user.type(code, '5');
    await waitFor(() =>
      expect(fakeApi.auth.verifyRegistration).toHaveBeenCalledWith('reg-1', '482915'),
    );
    expect(fakeApi.auth.verifyRegistration).toHaveBeenCalledTimes(1);
  });

  it('SPEC-029-03-SC02 — coller « 482 915 » remplit les six cases et vérifie le code', async () => {
    const user = userEvent.setup({ delay: null });
    const code = await reachTheCode(user);
    fireEvent.change(code, { target: { value: '482 915' } });
    expect(code).toHaveValue('482915');
    await waitFor(() =>
      expect(fakeApi.auth.verifyRegistration).toHaveBeenCalledWith('reg-1', '482915'),
    );
  });

  it('SPEC-029-03-SC03 — « Modifier l’adresse e-mail » revient au champ de l’e-mail, l’adresse toujours écrite', async () => {
    const user = userEvent.setup({ delay: null });
    render(<LoginPanel methods={null} onSignedIn={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /E-mail/ }));
    await user.type(screen.getByRole('textbox', { name: 'E-mail' }), 'abakar@gmail.com');
    await user.click(screen.getByRole('button', { name: 'Recevoir un code' }));
    expect(await screen.findByRole('textbox', { name: 'Code à 6 chiffres' })).toBeInTheDocument();
    expect(fakeApi.auth.requestEmailCode).toHaveBeenCalledWith('abakar@gmail.com');
    await user.click(screen.getByRole('button', { name: 'Modifier l’adresse e-mail' }));
    expect(await screen.findByRole('textbox', { name: 'E-mail' })).toHaveValue('abakar@gmail.com');
  });

  it('SPEC-029-03-SC04 — les règles du nouveau mot de passe se cochent pendant la saisie, sans message rouge', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.type(field.name(), 'Abakar Mahamat');
    await user.type(field.password(), 'abakarmahamat1');
    const rules = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(rules).toEqual([
      'Au moins 8 caractères : fait',
      'Pas un mot de passe courant ni une suite (azerty, 12345678…) : fait',
      'Ni votre nom, ni votre e-mail, ni votre numéro : à faire',
    ]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('SPEC-029-03-SC08 — le numéro tapé se groupe dans le champ, clavier numérique', async () => {
    const user = userEvent.setup({ delay: null });
    renderCustomerSignup();
    await user.type(field.phone(), '66123456');
    expect(field.phone()).toHaveValue('66 12 34 56');
    expect(field.phone()).toHaveAttribute('inputmode', 'tel');
  });
});
