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
  nav.router.push.mockClear();
});
afterEach(() => {
  resetBrowser();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

/**
 * FEAT-045 (SPEC-045-01 R3): the address the courier app's or the restaurant console's sign-up link
 * leads a signed-in account to (`/compte?inscription=livreur`, then `/profil?devenir=livreur`).
 */
function arriveFrom(devenir: 'livreur' | 'restaurant'): void {
  window.history.replaceState(null, '', `/profil?devenir=${devenir}`);
}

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

describe('SPEC-044-05 — « Devenir livreur », « Inscrire mon restaurant »', () => {
  it('SPEC-044-05-SC13 — « Devenir livreur » suit la règle : rien n’est envoyé, les messages, l’encadré, le focus', async () => {
    fakeApi.auth.neighbourhoods.mockResolvedValue({
      neighbourhoods: [{ id: 'n-klemat', name: 'Klemat' }],
    });
    // FEAT-045 (SPEC-044-05 v3): the form shows to an account arriving from the courier app's link.
    arriveFrom('livreur');
    const user = await openProfile();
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
    arriveFrom('restaurant');
    const user = await openProfile();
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

// FEAT-045 (SPEC-045-01 v2): the profile of a customer speaks of the customer only.
describe('SPEC-045-01 — « Mon profil » sans les autres portails', () => {
  it('SPEC-045-01-SC05 — le profil d’un client : ni « Travailler avec DJAFAT », ni « Devenir livreur », ni « Inscrire mon restaurant » ; « Se déconnecter » seul', async () => {
    await openProfile();
    expect(screen.queryByText('Travailler avec DJAFAT')).toBeNull();
    expect(screen.queryByText(/Devenir livreur|Inscrire mon restaurant/)).toBeNull();
    expect(screen.queryByLabelText('Date de naissance')).toBeNull();
    expect(screen.queryByLabelText('Nom du restaurant')).toBeNull();
    expect(
      screen.getAllByRole('button', { name: /déconnecter/i }).map((b) => b.textContent),
    ).toEqual(['Se déconnecter']);
  });

  it('SPEC-045-01-SC06 — arrivé par le lien de l’application livreur : « Devenir livreur » ouvert, rien du restaurant', async () => {
    arriveFrom('livreur');
    await openProfile();
    expect(await screen.findByRole('heading', { name: 'Devenir livreur' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date de naissance')).toBeInTheDocument();
    expect(screen.queryByText(/Inscrire mon restaurant|Travailler avec DJAFAT/)).toBeNull();
    // Review FEAT-045 2.7: a region named by its role, never the other one's.
    expect(screen.getByRole('region', { name: 'Livreur' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Restaurant' })).toBeNull();
    // Review FEAT-045 2.2: the form is for this account — its e-mail is still to confirm.
    expect(
      screen.getByText('Pour devenir livreur, confirmez d’abord votre adresse e-mail (plus haut).'),
    ).toBeInTheDocument();
  });

  it('SPEC-045-01-SC06 — arrivé par le lien de la console restaurant : « Inscrire mon restaurant » ouvert, rien du livreur', async () => {
    arriveFrom('restaurant');
    await openProfile();
    expect(
      await screen.findByRole('heading', { name: 'Inscrire mon restaurant' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nom du restaurant')).toBeInTheDocument();
    expect(screen.queryByText(/Devenir livreur|Travailler avec DJAFAT/)).toBeNull();
    expect(screen.getByRole('region', { name: 'Restaurant' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Livreur' })).toBeNull();
  });

  it('SPEC-045-01-SC06 — déjà livreur, arrivé par ce lien : le chemin de son application, pas de formulaire', async () => {
    arriveFrom('livreur');
    await openProfile(profile({ roles: ['customer', 'courier'] }));
    expect(
      await screen.findByText('Vous êtes livreur : ouvrez l’application DJAFAT Livreur.'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Date de naissance')).toBeNull();
    expect(screen.queryByText(/Inscrire mon restaurant/)).toBeNull();
    // Review FEAT-045 2.2: no form offered, so no e-mail asked for.
    expect(screen.queryByText(/confirmez d’abord votre adresse e-mail/)).toBeNull();
  });

  it('SPEC-045-01-SC06 — de l’équipe d’un restaurant, arrivé par le lien de la console : la phrase de SPEC-022-08 R5, sans formulaire ni e-mail demandé', async () => {
    arriveFrom('restaurant');
    await openProfile(profile({ roles: ['customer', 'restaurant_staff'] }));
    expect(
      await screen.findByText(
        "Ce compte fait partie de l'équipe d'un restaurant : inscrivez le vôtre avec un autre compte.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Nom du restaurant')).toBeNull();
    expect(screen.queryByText(/confirmez d’abord votre adresse e-mail/)).toBeNull();
  });

  it('SPEC-045-01-SC06 — déjà responsable d’un restaurant, arrivé par ce lien : le chemin de la console, sans e-mail demandé', async () => {
    arriveFrom('restaurant');
    await openProfile(profile({ roles: ['customer', 'restaurant_owner'] }));
    expect(
      await screen.findByText('Vous avez un restaurant : ouvrez la console restaurant.'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Nom du restaurant')).toBeNull();
    expect(screen.queryByText(/confirmez d’abord votre adresse e-mail/)).toBeNull();
  });

  it('SPEC-045-01-SC06 — « Annuler », puis « Devenir livreur » : le formulaire revient, son titre prend le focus', async () => {
    arriveFrom('livreur');
    const user = await openProfile();
    await screen.findByRole('heading', { name: 'Devenir livreur' });
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByLabelText('Date de naissance')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Devenir livreur' }));
    const title = await screen.findByRole('heading', { name: 'Devenir livreur' });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByLabelText('Date de naissance')).toBeInTheDocument();
  });

  it('SPEC-045-01-SC06 — « Annuler », puis « Inscrire mon restaurant » : le formulaire revient, son titre prend le focus', async () => {
    arriveFrom('restaurant');
    const user = await openProfile();
    await screen.findByRole('heading', { name: 'Inscrire mon restaurant' });
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByLabelText('Nom du restaurant')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Inscrire mon restaurant' }));
    const title = await screen.findByRole('heading', { name: 'Inscrire mon restaurant' });
    await waitFor(() => expect(title).toHaveFocus());
    expect(screen.getByLabelText('Nom du restaurant')).toBeInTheDocument();
  });

  it('SPEC-045-01 (cas limites) — `/profil?devenir=` d’une autre valeur (admin, client, vide) : pas de carte', async () => {
    fakeApi.auth.me.mockResolvedValue(profile());
    for (const asked of ['admin', 'client', '']) {
      window.history.replaceState(null, '', `/profil?devenir=${asked}`);
      const { unmount } = render(<ProfilePage />);
      await screen.findByRole('heading', { name: 'Mon profil' });
      expect(screen.queryByRole('region', { name: /Livreur|Restaurant/ })).toBeNull();
      expect(screen.queryByText(/Devenir livreur|Inscrire mon restaurant/)).toBeNull();
      unmount();
    }
  });

  // Review FEAT-045 S1: back to this very page after signing in, `?devenir=` included.
  it('SPEC-045-01-SC08 — sans session sur /profil?devenir=livreur : la connexion demandée garde l’adresse', async () => {
    resetBrowser();
    arriveFrom('livreur');
    render(<ProfilePage />);
    await waitFor(() =>
      expect(nav.router.push).toHaveBeenCalledWith(
        '/compte?redirect=%2Fprofil%3Fdevenir%3Dlivreur',
      ),
    );
    expect(fakeApi.auth.me).not.toHaveBeenCalled();
  });

  it('SPEC-045-01-SC08 — la session refusée (GET /me : 401) sur /profil?devenir=livreur : la connexion demandée garde l’adresse', async () => {
    fakeApi.auth.me.mockRejectedValue(
      new ApiClientError({ status: 401, code: 'UNAUTHENTICATED', message: 'expired' }),
    );
    arriveFrom('livreur');
    render(<ProfilePage />);
    await waitFor(() =>
      expect(nav.router.push).toHaveBeenCalledWith(
        '/compte?redirect=%2Fprofil%3Fdevenir%3Dlivreur',
      ),
    );
    expect(fakeApi.auth.me).toHaveBeenCalledTimes(1);
  });
});
