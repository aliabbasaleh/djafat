// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  emailSuggestionText,
  personNameError,
  SIGNUP_STEP_FIELDS,
  validateCourierFields,
  validateRestaurantFields,
  type MeProfile,
} from '@djafat/sdk';
import { ndjamenaDate } from '@djafat/core';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { screenWidth } from '@/test/screen-width';
import ProfilePage from './page';

/**
 * FEAT-044 (SPEC-044-05): every form of « Mon profil » follows the sign-in's error rule, with its
 * input aids. The words are those the spec names (the sdk's own messages, `account-form`).
 */

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/profil',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({
  api: (await import('@/test/fake-api')).fakeApi,
  // « Travailler avec DJAFAT » links to the consoles (`SignupDone`, `WorkSection`).
  appUrl: () => null,
}));

const CLIENT = {
  id: 'u-client',
  phone: '+23566000001',
  fullName: 'Client Test',
  roles: ['customer'],
} as const;

function profile(patch: Partial<MeProfile> = {}): MeProfile {
  return {
    id: 'u-client',
    phone: '+23566000001',
    email: null,
    emailVerified: false,
    phoneVerified: true,
    hasPassword: false,
    fullName: 'Client Test',
    roles: ['customer'],
    ...patch,
  };
}

const quote = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const NETWORK_TEXT =
  'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.';

async function openProfile(me: MeProfile = profile()) {
  fakeApi.auth.me.mockResolvedValue(me);
  const user = userEvent.setup();
  render(<ProfilePage />);
  await screen.findByRole('heading', { name: 'Mon profil' });
  return user;
}

/** The card holding the e-mail form (its own « Mot de passe actuel », not the password card's). */
const emailCard = () =>
  screen.getByLabelText(/^(Ajouter un e-mail|Changer d’e-mail)$/).closest('section') as HTMLElement;
const emailField = () => screen.getByLabelText(/^(Ajouter un e-mail|Changer d’e-mail)$/);
const nameField = () => screen.getByLabelText('Votre nom');

/** A rule of the new password's checklist, and whether it reads as met. */
function ruleMet(text: string): boolean {
  const item = screen.getByText(text).closest('li');
  return (item?.textContent ?? '').includes(': fait');
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  signIn(CLIENT);
  screenWidth(1366);
});
afterEach(() => {
  resetBrowser();
  vi.unstubAllGlobals();
});

describe('SPEC-044-05 — le nom', () => {
  it('SPEC-044-05-SC01 — rien pendant la saisie, le message en quittant, parti à la touche', async () => {
    const user = await openProfile();
    const wrong = personNameError('4');
    expect(wrong).not.toBeNull();
    await user.clear(nameField());
    await user.type(nameField(), '4');
    expect(nameField()).not.toHaveAccessibleDescription(quote(wrong ?? ''));
    await user.tab();
    expect(nameField()).toHaveAccessibleDescription(quote(wrong ?? ''));
    await user.clear(nameField());
    await user.type(nameField(), 'Client Test');
    expect(nameField()).not.toHaveAccessibleDescription(quote(wrong ?? ''));
    expect(nameField()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('SPEC-044-05-SC02 — le nom vide envoyé : aucune requête, le message, le focus', async () => {
    const user = await openProfile();
    const missing = personNameError('') ?? '';
    await user.clear(nameField());
    await user.click(screen.getByRole('button', { name: 'Enregistrer le nom' }));
    expect(fakeApi.auth.updateName).not.toHaveBeenCalled();
    expect(nameField()).toHaveAccessibleDescription(quote(missing));
    await waitFor(() => expect(nameField()).toHaveFocus());
    expect(nameField().closest('form')).toHaveAttribute('novalidate');
  });
});

describe('SPEC-044-05 — l’e-mail', () => {
  it('SPEC-044-05-SC03 — l’e-mail mal formé, dit en quittant ; rien n’est envoyé', async () => {
    const user = await openProfile();
    await user.type(emailField(), 'client@');
    expect(emailField()).not.toHaveAccessibleDescription(quote('Adresse e-mail invalide.'));
    await user.tab();
    expect(emailField()).toHaveAccessibleDescription(quote('Adresse e-mail invalide.'));
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    expect(fakeApi.auth.requestEmailVerification).not.toHaveBeenCalled();
  });

  it('SPEC-044-05-SC04 — la faute de frappe arrête l’envoi une fois', async () => {
    const user = await openProfile();
    await user.type(emailField(), 'client@gmial.com');
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    expect(screen.getByText(emailSuggestionText('client@gmail.com'))).toBeInTheDocument();
    expect(fakeApi.auth.requestEmailVerification).not.toHaveBeenCalled();
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    await waitFor(() =>
      expect(fakeApi.auth.requestEmailVerification).toHaveBeenCalledWith(
        'client@gmial.com',
        undefined,
      ),
    );
  });

  it('SPEC-044-05-SC05 — le mot de passe actuel manquant', async () => {
    const user = await openProfile(
      profile({ email: 'client@gmail.com', emailVerified: true, hasPassword: true }),
    );
    await user.type(emailField(), 'nouveau@gmail.com');
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    const current = within(emailCard()).getByLabelText('Mot de passe actuel');
    expect(current).toHaveAccessibleDescription(quote('Indiquez votre mot de passe.'));
    await waitFor(() => expect(current).toHaveFocus());
    expect(fakeApi.auth.requestEmailVerification).not.toHaveBeenCalled();
  });

  it('SPEC-044-05-SC06 — les erreurs du serveur de l’e-mail sous leur champ ; tout reste', async () => {
    const user = await openProfile(
      profile({ email: 'client@gmail.com', emailVerified: true, hasPassword: true }),
    );
    fakeApi.auth.requestEmailVerification.mockRejectedValueOnce(
      new ApiClientError({ status: 401, code: 'CURRENT_PASSWORD_INCORRECT', message: 'Wrong' }),
    );
    await user.type(emailField(), 'nouveau@gmail.com');
    await user.type(within(emailCard()).getByLabelText('Mot de passe actuel'), 'mauvais-mot');
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    const current = within(emailCard()).getByLabelText('Mot de passe actuel');
    await waitFor(() =>
      expect(current).toHaveAccessibleDescription(quote('Mot de passe actuel incorrect.')),
    );
    expect(emailField()).toHaveValue('nouveau@gmail.com');

    fakeApi.auth.requestEmailVerification.mockResolvedValue({ status: 'sent' });
    fakeApi.auth.confirmEmail.mockRejectedValue(
      new ApiClientError({ status: 409, code: 'EMAIL_ALREADY_USED', message: 'Taken' }),
    );
    await user.clear(current);
    await user.type(current, 'bon-mot-de-passe');
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    await user.type(await screen.findByLabelText('Code à 6 chiffres'), '123456');
    await waitFor(() =>
      expect(emailField()).toHaveAccessibleDescription(
        quote('Cette adresse est déjà utilisée par un autre compte.'),
      ),
    );
    expect(emailField()).toHaveValue('nouveau@gmail.com');
  });

  it('SPEC-044-05-SC07 — le code par e-mail en six cases, collé, vérifié tout seul une fois', async () => {
    const user = await openProfile();
    await user.type(emailField(), 'client@gmail.com');
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    const code = await screen.findByLabelText('Code à 6 chiffres');
    await user.click(code);
    await user.paste('Code : 482915');
    expect(code).toHaveValue('482915');
    await waitFor(() => expect(fakeApi.auth.confirmEmail).toHaveBeenCalledTimes(1));
    expect(fakeApi.auth.confirmEmail).toHaveBeenCalledWith('client@gmail.com', '482915');
  });

  it('SPEC-044-05 R1 (cas limites) — le réseau coupé pendant la vérification du code : le message en haut, pas sous les cases', async () => {
    fakeApi.auth.confirmEmail.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    const user = await openProfile();
    await user.type(emailField(), 'client@gmail.com');
    await user.click(within(emailCard()).getByRole('button', { name: 'Recevoir un code' }));
    const code = await screen.findByLabelText('Code à 6 chiffres');
    await user.type(code, '482915');
    const alert = await screen.findByText(NETWORK_TEXT);
    expect(within(emailCard()).queryByText(NETWORK_TEXT)).toBeNull();
    expect(alert.closest('[role="alert"]')).not.toBeNull();
    expect(code).not.toHaveAttribute('aria-invalid', 'true');
    expect(code).toHaveValue('482915');
  });
});

describe('SPEC-044-05 — le numéro', () => {
  it('SPEC-044-05-SC08 — le code par SMS en six cases, vérifié au sixième chiffre', async () => {
    fakeApi.auth.methods.mockResolvedValue({
      methods: [
        { id: 'email', available: true },
        { id: 'sms', available: true },
      ],
    });
    fakeApi.auth.verifyPhone.mockRejectedValue(
      new ApiClientError({ status: 401, code: 'OTP_INVALID', message: 'Invalid' }),
    );
    const user = await openProfile(profile({ phoneVerified: false }));
    await user.click(await screen.findByRole('button', { name: /Confirmer par SMS/ }));
    const code = await screen.findByLabelText('Code à 6 chiffres');
    expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    await user.type(code, '123456');
    await waitFor(() => expect(fakeApi.auth.verifyPhone).toHaveBeenCalledTimes(1));
    expect(fakeApi.auth.verifyPhone).toHaveBeenCalledWith('123456');
    expect(await screen.findByText('Code invalide ou expiré.')).toBeInTheDocument();
    // Under the boxes: the code field carries it.
    expect(code).toHaveAttribute('aria-invalid', 'true');
    expect(code).toHaveAccessibleDescription(quote('Code invalide ou expiré.'));
  });

  it('SPEC-044-05 R1 (cas limites) — le réseau coupé pendant la vérification par SMS : le message en haut de la carte, pas sous les cases', async () => {
    fakeApi.auth.methods.mockResolvedValue({
      methods: [
        { id: 'email', available: true },
        { id: 'sms', available: true },
      ],
    });
    fakeApi.auth.verifyPhone.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    const user = await openProfile(profile({ phoneVerified: false }));
    await user.click(await screen.findByRole('button', { name: /Confirmer par SMS/ }));
    const code = await screen.findByLabelText('Code à 6 chiffres');
    await user.type(code, '123456');
    const alert = await screen.findByText(NETWORK_TEXT);
    expect(alert.closest('[role="alert"]')).not.toBeNull();
    expect(code).not.toHaveAttribute('aria-invalid', 'true');
    expect(code).not.toHaveAccessibleDescription(quote(NETWORK_TEXT));
  });

  it('SPEC-044-05-SC12 — le numéro du compte groupé ; un numéro étranger tel quel', async () => {
    await openProfile();
    expect(screen.getByText(/\+235 66 00 00 01/)).toBeInTheDocument();
    expect(screen.queryByText(/\+23566000001/)).toBeNull();
  });

  it('SPEC-044-05-SC12 — un numéro d’un autre pays reste tel qu’il est enregistré', async () => {
    await openProfile(profile({ phone: '+33612345678' }));
    expect(screen.getByText(/\+33612345678/)).toBeInTheDocument();
  });
});

describe('SPEC-044-05 — le mot de passe', () => {
  const withEmail = () => profile({ email: 'client@gmail.com', emailVerified: true });

  it('SPEC-044-05-SC09 — le nouveau mot de passe coche ses règles pendant la saisie', async () => {
    const user = await openProfile(withEmail());
    const field = screen.getByLabelText('Nouveau mot de passe');
    await user.type(field, 'abc');
    expect(ruleMet('Au moins 8 caractères')).toBe(false);
    await user.clear(field);
    await user.type(field, 'azertyuiop');
    expect(ruleMet('Au moins 8 caractères')).toBe(true);
    expect(ruleMet('Pas un mot de passe courant ni une suite (azerty, 12345678…)')).toBe(false);
    await user.clear(field);
    await user.type(field, 'Bissap-2026!');
    expect(ruleMet('Au moins 8 caractères')).toBe(true);
    expect(ruleMet('Pas un mot de passe courant ni une suite (azerty, 12345678…)')).toBe(true);
    expect(ruleMet('Ni votre nom, ni votre e-mail, ni votre numéro')).toBe(true);
    // Never an error while typing: the field is not marked invalid.
    expect(field).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('SPEC-044-05-SC10 — la confirmation suit le nouveau mot de passe', async () => {
    const user = await openProfile(withEmail());
    const next = screen.getByLabelText('Nouveau mot de passe');
    const confirm = screen.getByLabelText('Confirmer le mot de passe');
    await user.type(next, 'Bissap-2026!');
    await user.type(confirm, 'Bissap-2026');
    await user.tab();
    expect(confirm).toHaveAccessibleDescription(quote('Les mots de passe ne correspondent pas.'));
    await user.type(next, '{Backspace}');
    expect(confirm).not.toHaveAccessibleDescription(
      quote('Les mots de passe ne correspondent pas.'),
    );
  });

  it('SPEC-044-05-SC11 — l’œil et « Majuscules activées » restent', async () => {
    const user = await openProfile(withEmail());
    const field = screen.getByLabelText('Nouveau mot de passe');
    expect(field).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Afficher : Nouveau mot de passe' }));
    expect(field).toHaveAttribute('type', 'text');
    fireEvent.keyDown(field, { key: 'A', modifierCapsLock: true });
    expect(screen.getByText('Majuscules activées')).toBeInTheDocument();
  });
});

describe('SPEC-044-05 — « Travailler avec DJAFAT »', () => {
  it('SPEC-044-05-SC13 — « Devenir livreur » suit la règle : rien n’est envoyé, les messages, l’encadré, le focus', async () => {
    fakeApi.auth.neighbourhoods.mockResolvedValue({
      neighbourhoods: [{ id: 'n-klemat', name: 'Klemat' }],
    });
    const user = await openProfile();
    await user.click(screen.getByRole('button', { name: 'Devenir livreur' }));
    const form = (await screen.findByLabelText('Date de naissance')).closest('form') as HTMLElement;

    // The birth date: nothing while typed, its message when left (under 18 on N'Djamena's date).
    const birth = within(form).getByLabelText('Date de naissance');
    await user.click(birth);
    fireEvent.change(birth, { target: { value: '2020-01-01' } });
    const expected = validateCourierFields(
      {
        vehicle: null,
        neighbourhood: '',
        neighbourhoodOther: '',
        birthDate: '2020-01-01',
        acceptTerms: false,
      },
      ndjamenaDate(new Date()),
    );
    const birthMessage = expected.birthDate ?? '';
    expect(birthMessage).not.toBe('');
    expect(birth).not.toHaveAccessibleDescription(quote(birthMessage));
    await user.tab();
    expect(birth).toHaveAccessibleDescription(quote(birthMessage));

    await user.click(within(form).getByRole('button', { name: 'Devenir livreur' }));
    expect(fakeApi.auth.becomeCourier).not.toHaveBeenCalled();
    // Every message of `validateCourierFields`, in the sign-up's order; the focus on the first wrong field.
    const order = SIGNUP_STEP_FIELDS.courier.filter((f) => expected[f]);
    expect(order.length).toBeGreaterThanOrEqual(3);
    const summary = within(form).getByRole('region', {
      name: `${order.length} points à corriger`,
    });
    expect(
      within(summary)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(order.map((f) => expected[f]));
    await waitFor(() =>
      expect(document.activeElement).toBe(form.querySelector(`[data-field="${order[0]}"]`)),
    );
  });

  it('SPEC-044-05-SC14 — « Inscrire mon restaurant » : le nom vidé, dit en quittant ; l’envoi vérifie tout', async () => {
    const user = await openProfile();
    await user.click(screen.getByRole('button', { name: 'Inscrire mon restaurant' }));
    const name = await screen.findByLabelText('Nom du restaurant');
    const form = name.closest('form') as HTMLElement;
    await user.type(name, 'Chez');
    await user.clear(name);
    const nameMessage =
      validateRestaurantFields({
        restaurantName: '',
        neighbourhood: '',
        neighbourhoodOther: '',
        acceptTerms: false,
      }).restaurantName ?? '';
    expect(nameMessage).not.toBe('');
    expect(name).not.toHaveAccessibleDescription(quote(nameMessage));
    await user.tab();
    expect(name).toHaveAccessibleDescription(quote(nameMessage));
    await user.click(within(form).getByRole('button', { name: 'Inscrire mon restaurant' }));
    expect(fakeApi.auth.registerRestaurant).not.toHaveBeenCalled();
    await waitFor(() => expect(name).toHaveFocus());
  });
});
