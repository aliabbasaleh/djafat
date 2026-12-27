// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, WHATSAPP_TEXT, type WhatsappCode } from '@djafat/sdk';
import { field, SIGNED_IN, setAccount } from '@/components/account/signup-test-kit';
import { isAuthenticated } from '@/lib/auth-storage';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import ComptePage from './page';

const nav = vi.hoisted(() => ({
  search: '',
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/compte',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(nav.search),
}));
// FEAT-023 (SPEC-045-01-SC09): the WhatsApp sign-in's two calls, which the shared fake has not.
const wa = vi.hoisted(() => ({ startWhatsapp: vi.fn(), whatsappStatus: vi.fn() }));
vi.mock('@/lib/api', async () => {
  const { fakeApi: shared } = await import('@/test/fake-api');
  return { api: { ...shared, auth: { ...shared.auth, ...wa } } };
});

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.search = '';
  nav.router.push.mockReset();
  nav.router.replace.mockReset();
  wa.startWhatsapp.mockReset();
  wa.whatsappStatus.mockReset();
  fakeApi.auth.signOut.mockImplementation(({ clearLocal }: { clearLocal: () => void }) => {
    clearLocal();
    return Promise.resolve({ revoked: true });
  });
});
afterEach(() => {
  resetBrowser();
});

/** « Se connecter » with an e-mail and a password (FEAT-020): the session opens at once. */
async function signInWithPassword(user: UserEvent): Promise<void> {
  fakeApi.auth.passwordLogin.mockResolvedValue({ status: 'signed_in', ...SIGNED_IN });
  await user.type(screen.getByRole('textbox', { name: 'E-mail' }), 'abakar@gmail.com');
  await user.type(screen.getByLabelText('Mot de passe'), 'Moursal-2026!');
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
}

/** A code to send on WhatsApp (SPEC-023-05 R1). */
const CODE: WhatsappCode = {
  token: 't-1',
  code: '482913',
  text: 'DJAFAT 482913',
  link: 'https://wa.me/23566000000?text=DJAFAT%20482913',
  number: '+23566000000',
  expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
};

/**
 * SPEC-023-05 R4: « Se connecter » → WhatsApp, the message sent from `phone`, which no account has
 * confirmed — then « Créer un compte ». Back from WhatsApp, the wait asks at once (R2).
 */
async function createAccountAfterWhatsapp(user: UserEvent, phone: string): Promise<void> {
  fakeApi.auth.methods.mockResolvedValue({
    methods: [
      { id: 'email', available: true },
      { id: 'whatsapp', available: true },
    ],
  });
  wa.startWhatsapp.mockResolvedValue(CODE);
  wa.whatsappStatus.mockResolvedValue({ status: 'not_confirmed', phone });
  render(<ComptePage />);
  if (screen.getByRole('tab', { name: 'Se connecter' }).getAttribute('aria-selected') !== 'true') {
    await user.click(screen.getByRole('tab', { name: 'Se connecter' }));
  }
  await user.click(await screen.findByRole('button', { name: /WhatsApp/ }));
  await screen.findByRole('link', { name: WHATSAPP_TEXT.open });
  const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
  });
  visible.mockRestore();
  expect(await screen.findByText(WHATSAPP_TEXT.notConfirmed)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: WHATSAPP_TEXT.createAccount }));
}

describe('SPEC-027-01 R6 — la page Compte', () => {
  it('SPEC-027-01-SC06 — connectée, /compte : son nom, son numéro, Mes adresses, Mon profil, Conditions d’utilisation et Déconnexion, qui ferme la session et ouvre l’accueil', async () => {
    const user = userEvent.setup();
    signIn();
    render(<ComptePage />);

    expect(await screen.findByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getByText('HO')).toBeInTheDocument();
    expect(screen.getByText('Hawa Oumar')).toBeInTheDocument();
    expect(screen.getByText('+235 66 55 54 07')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mes adresses' })).toHaveAttribute('href', '/adresses');
    expect(screen.getByRole('link', { name: 'Mon profil' })).toHaveAttribute('href', '/profil');
    expect(screen.getByRole('link', { name: 'Conditions d’utilisation' })).toHaveAttribute(
      'href',
      '/conditions',
    );
    expect(nav.router.replace).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Déconnexion' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/'));
    expect(fakeApi.auth.signOut).toHaveBeenCalledTimes(1);
    expect(isAuthenticated()).toBe(false);
  });

  // FEAT-045 (SPEC-045-01 v2, FEAT-045-Q24): « Déconnexion » is the only way to sign out here.
  it('SPEC-045-01-SC07 — la page Compte : « Déconnexion » seule, rien des autres portails', async () => {
    signIn();
    render(<ComptePage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getAllByRole('button').map((b) => b.textContent?.trim())).toEqual([
      'Déconnexion',
    ]);
    expect(
      screen.queryByText(/tous les appareils|Devenir livreur|Inscrire mon restaurant/),
    ).toBeNull();
  });

  it('SPEC-027-01 R6 — sans nom : « Mon compte »', async () => {
    signIn({ id: 'u-2', phone: '+23599000001', fullName: null, roles: ['customer'] });
    render(<ComptePage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getByText('Mon compte')).toBeInTheDocument();
    expect(screen.getByText('+235 99 00 00 01')).toBeInTheDocument();
  });

  it('SPEC-027-01-SC07 — connectée, /compte?redirect=/panier : elle arrive sur /panier, comme aujourd’hui', async () => {
    signIn();
    nav.search = 'redirect=%2Fpanier';
    render(<ComptePage />);
    await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith('/panier'));
    expect(screen.queryByRole('button', { name: 'Déconnexion' })).toBeNull();
  });

  // SPEC-027-01 v3 (FEAT-046): the restaurant console's link, the only one that opens a form.
  it('SPEC-027-01 R6, SPEC-046-03-SC04 — avec inscription=restaurant dans l’adresse, /compte fait ce qu’il fait aujourd’hui (SPEC-022-08)', async () => {
    signIn();
    nav.search = 'inscription=restaurant';
    render(<ComptePage />);
    await waitFor(() =>
      expect(nav.router.replace).toHaveBeenCalledWith('/profil?devenir=restaurant'),
    );
  });

  it('SPEC-046-03-SC02 — connectée, /compte?inscription=livreur : la page Compte, pas « Mon profil »', async () => {
    signIn();
    nav.search = 'inscription=livreur';
    render(<ComptePage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(nav.router.replace).not.toHaveBeenCalled();
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it('SPEC-046-03-SC02 — connectée, /compte?inscription=livreur&redirect=/panier : elle va à /panier', async () => {
    signIn();
    nav.search = 'inscription=livreur&redirect=%2Fpanier';
    render(<ComptePage />);
    await waitFor(() => expect(nav.router.replace).toHaveBeenCalledWith('/panier'));
    expect(nav.router.replace).not.toHaveBeenCalledWith('/profil?devenir=livreur');
  });

  it('SPEC-027-01 R6 — un visiteur : la connexion et l’inscription d’aujourd’hui', () => {
    render(<ComptePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Mon compte' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Se connecter' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Créer un compte' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Déconnexion' })).toBeNull();
  });
});

// FEAT-046 (SPEC-046-03): the courier signs up in the courier app; its old link here is a customer's.
describe('SPEC-046-03 — le site sans formulaire de livreur', () => {
  it('SPEC-046-03-SC01 — un visiteur sur /compte?inscription=livreur : « Créer un compte » montre le formulaire du client', () => {
    nav.search = 'inscription=livreur';
    render(<ComptePage />);
    expect(screen.getByRole('tab', { name: 'Créer un compte' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Créer mon compte' })).toBeInTheDocument();
    expect(screen.queryByText(/Livreur|Étape 1 sur 2/)).toBeNull();
    expect(screen.queryByRole('group', { name: 'Véhicule' })).toBeNull();
    expect(screen.queryByLabelText(/Date de naissance/)).toBeNull();
  });

  it('SPEC-046-03-SC04 — un visiteur sur /compte?inscription=restaurant : « Étape 1 sur 2 · Restaurant », comme avant', () => {
    nav.search = 'inscription=restaurant';
    render(<ComptePage />);
    expect(screen.getByText('Étape 1 sur 2 · Restaurant')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vous' })).toBeInTheDocument();
  });
});

// FEAT-045 (SPEC-045-01 v3, review FEAT-045 S1, S2): a visitor who came by the courier app's or the
// restaurant console's link keeps it — signing in, or creating the account after WhatsApp.
describe('SPEC-045-01 — le lien d’un autre portail, pour un visiteur', () => {
  // SPEC-045-01 v4 (FEAT-046): the courier app's old link is a customer's « Créer un compte ».
  it('SPEC-045-01-SC08, SPEC-046-03 R2 — l’ancien lien de l’application livreur, connecté par « Se connecter » : l’accueil, comme /compte, pas « Mon profil »', async () => {
    const user = userEvent.setup({ delay: null });
    nav.search = 'inscription=livreur';
    render(<ComptePage />);
    await user.click(screen.getByRole('tab', { name: 'Se connecter' }));
    await signInWithPassword(user);
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/'));
    expect(nav.router.push).toHaveBeenCalledTimes(1);
    expect(isAuthenticated()).toBe(true);
  });

  it('SPEC-045-01-SC08 — lien de la console restaurant, « Se connecter » sous le numéro déjà utilisé : « Mon profil », la carte « Restaurant »', async () => {
    const user = userEvent.setup({ delay: null });
    fakeApi.auth.neighbourhoods.mockResolvedValue({
      neighbourhoods: [{ id: 'n-moursal', name: 'Moursal' }],
    });
    fakeApi.auth.register.mockRejectedValue(
      new ApiClientError({ status: 409, code: 'PHONE_ALREADY_USED', message: 'taken' }),
    );
    nav.search = 'inscription=restaurant';
    render(<ComptePage />);
    setAccount();
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Nom du restaurant' }), {
      target: { value: 'Chez Hawa' },
    });
    const quartier = screen.getByRole('combobox', { name: "Quartier (N'Djamena)" });
    await waitFor(() =>
      expect(within(quartier).getByRole('option', { name: 'Moursal' })).toBeInTheDocument(),
    );
    await user.selectOptions(quartier, 'n-moursal');
    await user.click(
      screen.getByRole('checkbox', { name: "J'accepte les conditions d'utilisation" }),
    );
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    await user.click(await screen.findByRole('button', { name: 'Se connecter' }));
    await signInWithPassword(user);
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/profil?devenir=restaurant'));
  });

  it('SPEC-045-01-SC08 — sans le lien d’un autre portail, la connexion suit `redirect`, comme avant', async () => {
    const user = userEvent.setup({ delay: null });
    nav.search = 'redirect=%2Fpanier';
    render(<ComptePage />);
    await signInWithPassword(user);
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/panier'));
  });

  it('SPEC-045-01-SC08 — renvoyé par « Mon profil » (`redirect=/profil?devenir=restaurant`) : la connexion y ramène, `devenir` compris', async () => {
    const user = userEvent.setup({ delay: null });
    nav.search = 'redirect=%2Fprofil%3Fdevenir%3Drestaurant';
    render(<ComptePage />);
    await signInWithPassword(user);
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/profil?devenir=restaurant'));
  });

  it('SPEC-045-01-SC09, SPEC-046-03-SC01 — l’ancien lien de l’application livreur, « Créer un compte » après WhatsApp : le formulaire du client, le numéro rempli', async () => {
    const user = userEvent.setup({ delay: null });
    nav.search = 'inscription=livreur';
    await createAccountAfterWhatsapp(user, '+23566123456');
    expect(await screen.findByRole('button', { name: 'Créer mon compte' })).toBeInTheDocument();
    expect(field.phone()).toHaveValue('66 12 34 56');
    expect(screen.queryByText(/Étape|Livreur/)).toBeNull();
  });

  it('SPEC-045-01-SC09 — lien de la console restaurant, « Créer un compte » après WhatsApp : « Étape 1 sur 2 · Restaurant », le numéro rempli', async () => {
    const user = userEvent.setup({ delay: null });
    fakeApi.auth.neighbourhoods.mockResolvedValue({
      neighbourhoods: [{ id: 'n-moursal', name: 'Moursal' }],
    });
    nav.search = 'inscription=restaurant';
    await createAccountAfterWhatsapp(user, '+23566123456');
    expect(await screen.findByText('Étape 1 sur 2 · Restaurant')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Vous' })).toBeInTheDocument();
    expect(field.phone()).toHaveValue('66 12 34 56');
  });

  it('SPEC-023-05-SC03, SPEC-045-01-SC09 — sans ce lien, « Créer un compte » après WhatsApp ouvre le formulaire du client, le numéro rempli', async () => {
    const user = userEvent.setup({ delay: null });
    await createAccountAfterWhatsapp(user, '+33612345678');
    expect(await screen.findByRole('button', { name: 'Créer mon compte' })).toBeInTheDocument();
    expect(field.phone()).toHaveValue('+33 6 12 34 56 78');
    expect(screen.queryByText(/Étape/)).toBeNull();
  });
});
