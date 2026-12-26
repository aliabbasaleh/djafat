// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, type Address } from '@djafat/sdk';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { screenWidth } from '@/test/screen-width';
import AdressesPage from './page';

/**
 * FEAT-044 — the address book: the form (SPEC-044-02), what is typed is not lost (SPEC-044-03) and
 * the list (SPEC-044-04). Every expected word comes from the specs.
 */

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/adresses',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

/** The demo customer: account number +23566000001 (« 66 00 00 01 » grouped). */
const CLIENT = {
  id: 'u-client',
  phone: '+23566000001',
  fullName: 'Client Test',
  roles: ['customer'],
} as const;

function address(patch: Partial<Address> = {}): Address {
  return {
    id: 'a-dom',
    label: 'Domicile',
    recipientPhone: '+23566000001',
    cityId: 'c-ndj',
    cityName: 'N’Djamena',
    quartier: 'Klemat',
    street: 'Rue 42',
    landmark: 'Près du rond-point Kondolé',
    instructions: null,
    lat: 12.14,
    lng: 15.062,
    geocodeStatus: 'ok',
    isDefault: true,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    landmarkId: null,
    landmarkName: null,
    landmarkRelation: null,
    doorHint: null,
    hasVoiceNote: false,
    learnedPoint: null,
    deliveryHint: null,
    ...patch,
  };
}

/** The demo « Domicile »: a quartier, a saved position, a Chad number — no landmark picked. */
const DOMICILE = address();
/** « Bureau »: only a name, as the server accepts it (FEAT-044-VIS01). */
const BUREAU = address({
  id: 'a-bur',
  label: 'Bureau',
  recipientPhone: null,
  cityName: null,
  quartier: null,
  street: null,
  landmark: null,
  lat: null,
  lng: null,
  geocodeStatus: 'manual',
  isDefault: false,
});

const MARCHE_CENTRAL = {
  id: 'lm-central',
  cityId: 'c-ndj',
  name: 'Marché central',
  kind: 'market',
  lat: 12.1,
  lng: 15.04,
};
const MARCHE_DEMBE = { ...MARCHE_CENTRAL, id: 'lm-dembe', name: 'Marché de Dembé' };

const NO_PLACE = 'Choisissez un repère dans la liste, ou touchez « Utiliser ma position ».';
const NOT_PICKED =
  'Choisissez ce repère dans la liste proposée, ou touchez « Utiliser ma position ».';
const NO_QUARTIER = 'Indiquez le quartier.';
const NO_PHONE = 'Indiquez le numéro du destinataire.';
const BAD_PHONE = 'Numéro invalide : 8 chiffres (ex. 66 12 34 56).';
// The titles keep « ? » with their last word (non-breaking space), as the screen shows them.
const LEAVE = 'Abandonner les modifications\u00a0?';
const REMOVE = 'Supprimer cette adresse\u00a0?';

const quote = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const quartier = () => screen.getByLabelText('Quartier');
const street = () => screen.getByLabelText('Rue (facultatif)');
const landmark = () => screen.getByLabelText('Repère proche');
const phone = () => screen.getByLabelText(/^Téléphone du destinataire/);
const label = () => screen.getByLabelText('Nom de l’adresse (facultatif)');
/** The list card of the address named `name`. */
const card = (name: string) => screen.getByText(name, { exact: true }).closest('li') as HTMLElement;

async function openPage(list: Address[] = [DOMICILE]) {
  fakeApi.addresses.list.mockResolvedValue(list);
  const user = userEvent.setup();
  render(
    <>
      {/* A link of the site, as the bar shows it (the page itself has none). */}
      <a href="/restaurants" onClick={(e) => e.preventDefault()}>
        Restaurants
      </a>
      <AdressesPage />
    </>,
  );
  await screen.findByRole('heading', { name: 'Mes adresses' });
  return user;
}

async function openNewForm() {
  const user = await openPage();
  await user.click(screen.getByRole('button', { name: 'Ajouter une adresse' }));
  await screen.findByRole('heading', { name: 'Nouvelle adresse' });
  return user;
}

async function pickMarcheCentral(user: ReturnType<typeof userEvent.setup>) {
  fakeApi.landmarks.search.mockResolvedValue([MARCHE_CENTRAL, MARCHE_DEMBE]);
  await user.type(landmark(), 'Marché');
  await user.click(await screen.findByRole('button', { name: 'Marché central' }));
}

function givePosition(accuracy = 12) {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (ok: (p: unknown) => void) =>
        ok({ coords: { latitude: 12.11, longitude: 15.05, accuracy } }),
    },
  });
}

function storageSnapshot(): string {
  const read = (s: Storage) =>
    Array.from({ length: s.length }, (_, i) => s.key(i))
      .sort()
      .map((k) => `${k}=${s.getItem(k ?? '')}`);
  return JSON.stringify([read(window.localStorage), read(window.sessionStorage)]);
}

function beforeUnloadIsStopped(): boolean {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

const FOLLOWING = Node.DOCUMENT_POSITION_FOLLOWING;
function expectInOrder(container: HTMLElement, texts: readonly string[]) {
  const all = container.textContent ?? '';
  let last = -1;
  for (const text of texts) {
    const at = all.indexOf(text);
    expect(at, text).toBeGreaterThan(last);
    last = at;
  }
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  signIn(CLIENT);
  screenWidth(1366);
  nav.router.push.mockReset();
});
afterEach(() => {
  resetBrowser();
  vi.unstubAllGlobals();
});

describe('SPEC-044-02 — le formulaire d’adresse', () => {
  it('SPEC-044-02-SC01 — le nom, puis les blocs « Où » et « Pour le livreur », puis les boutons', async () => {
    await openNewForm();
    const where = screen.getByRole('group', { name: 'Où' });
    const forCourier = screen.getByRole('group', { name: 'Pour le livreur' });
    const add = screen.getByRole('button', { name: 'Ajouter' });
    expect(label().compareDocumentPosition(where) & FOLLOWING).toBeTruthy();
    expect(where.compareDocumentPosition(forCourier) & FOLLOWING).toBeTruthy();
    expect(forCourier.compareDocumentPosition(add) & FOLLOWING).toBeTruthy();
    expect(
      add.compareDocumentPosition(screen.getByRole('button', { name: 'Annuler' })) & FOLLOWING,
    ).toBeTruthy();
    expectInOrder(where, ['Quartier', 'Rue (facultatif)', 'Repère proche', 'Utiliser ma position']);
    expectInOrder(forCourier, [
      'Téléphone du destinataire',
      'Indication pour le portail (facultatif)',
      'Autre précision (facultatif)',
      'Note vocale pour le livreur (facultatif)',
      'Instructions de livraison (facultatif)',
    ]);
    // The three required fields carry no « (facultatif) ».
    expect(within(where).getByText('Quartier', { selector: 'label' })).toBeInTheDocument();
    expect(within(where).getByText('Repère proche', { selector: 'label' })).toBeInTheDocument();
    expect(
      within(forCourier).getByText('Téléphone du destinataire', { selector: 'label' }),
    ).toBeInTheDocument();
  });

  it('SPEC-044-02-SC02 — rien pendant la première saisie, le message en quittant, parti à la touche qui complète', async () => {
    const user = await openNewForm();
    await user.clear(phone());
    await user.type(phone(), '6612');
    expect(phone()).not.toHaveAccessibleDescription(quote(BAD_PHONE));
    await user.tab();
    expect(phone()).toHaveAccessibleDescription(quote(BAD_PHONE));
    await user.type(phone(), '345');
    expect(phone()).toHaveAccessibleDescription(quote(BAD_PHONE));
    await user.type(phone(), '6');
    expect(phone()).toHaveValue('66 12 34 56');
    expect(phone()).not.toHaveAccessibleDescription(quote(BAD_PHONE));
  });

  it('SPEC-044-02-SC03 — un champ traversé sans y taper ne dit rien', async () => {
    const user = await openNewForm();
    await user.click(quartier());
    await user.tab();
    expect(quartier()).not.toHaveAttribute('aria-invalid', 'true');
    expect(quartier()).not.toHaveAccessibleDescription(quote(NO_QUARTIER));
  });

  it('SPEC-044-02-SC04 — l’envoi refusé : rien n’est envoyé, les messages, l’encadré, le focus', async () => {
    const user = await openNewForm();
    await user.type(label(), 'Bureau');
    await user.clear(phone());
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(fakeApi.addresses.create).not.toHaveBeenCalled();
    expect(quartier()).toHaveAccessibleDescription(quote(NO_QUARTIER));
    expect(landmark()).toHaveAccessibleDescription(quote(NO_PLACE));
    expect(phone()).toHaveAccessibleDescription(quote(NO_PHONE));
    const summary = screen.getByRole('region', { name: '3 points à corriger' });
    expect(
      within(summary)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual([NO_QUARTIER, NO_PLACE, NO_PHONE]);
    await waitFor(() => expect(quartier()).toHaveFocus());
    expect(label()).toHaveValue('Bureau');
  });

  it('SPEC-044-02-SC05 — un point de l’encadré mène à son champ ; l’encadré part avec le dernier problème', async () => {
    const user = await openNewForm();
    await user.clear(phone());
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    const summary = screen.getByRole('region', { name: '3 points à corriger' });
    await user.click(within(summary).getByRole('button', { name: NO_PHONE }));
    await waitFor(() => expect(phone()).toHaveFocus());
    await user.type(quartier(), 'Klemat');
    expect(screen.getByRole('region', { name: '2 points à corriger' })).toBeInTheDocument();
    await pickMarcheCentral(user);
    expect(await screen.findByRole('region', { name: '1 point à corriger' })).toBeInTheDocument();
    await user.type(phone(), '66000001');
    expect(screen.queryByRole('region', { name: /points? à corriger/ })).toBeNull();
  });

  it('SPEC-044-02-SC06 — un repère tapé mais pas choisi ; choisi dans la liste, il compte', async () => {
    const user = await openNewForm();
    await pickMarcheCentral(user);
    expect(screen.queryByText(NOT_PICKED)).toBeNull();
    expect(landmark()).not.toHaveAccessibleDescription(quote(NOT_PICKED));
    expect(screen.getByText(/Repère choisi : Marché central/)).toBeInTheDocument();

    // Typed again and left for another field without picking: the choice is gone, the message shows.
    await user.clear(landmark());
    await user.type(landmark(), 'Marché');
    await user.click(quartier());
    expect(landmark()).toHaveAccessibleDescription(quote(NOT_PICKED));
  });

  it('SPEC-044-02-SC07 — la position remplace le repère', async () => {
    const user = await openNewForm();
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(landmark()).toHaveAccessibleDescription(quote(NO_PLACE));
    givePosition(12);
    await user.click(screen.getByRole('button', { name: 'Utiliser ma position' }));
    const status = await screen.findByText('Position enregistrée (précision ± 12 m).');
    // SPEC-044-02 UI: the position's line is announced.
    expect(status.closest('[aria-live="polite"]')).not.toBeNull();
    expect(landmark()).not.toHaveAccessibleDescription(quote(NO_PLACE));
    fakeApi.addresses.create.mockResolvedValue(address({ id: 'a-new' }));
    await user.type(quartier(), 'Klemat');
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    await waitFor(() => expect(fakeApi.addresses.create).toHaveBeenCalledTimes(1));
    expect(fakeApi.addresses.create).toHaveBeenCalledWith(
      expect.objectContaining({
        quartier: 'Klemat',
        recipientPhone: '+23566000001',
        coordinates: { lat: 12.11, lng: 15.05 },
      }),
    );
  });

  it('SPEC-044-02-SC07 — une position qui arrive après coup garde ce qui a été tapé entre-temps', async () => {
    const user = await openNewForm();
    let answer: ((p: unknown) => void) | undefined;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (ok: (p: unknown) => void) => (answer = ok) },
    });
    await user.click(screen.getByRole('button', { name: 'Utiliser ma position' }));
    await user.type(quartier(), 'Klemat');
    act(() => answer?.({ coords: { latitude: 12.11, longitude: 15.05, accuracy: 20 } }));
    expect(await screen.findByText('Position enregistrée (précision ± 20 m).')).toBeInTheDocument();
    expect(quartier()).toHaveValue('Klemat');
  });

  it('SPEC-044-02 (UI, FEAT-044-Q27) — fermé, le formulaire rend le focus au bouton qui l’a ouvert', async () => {
    const user = await openPage([DOMICILE]);
    await user.click(screen.getByRole('button', { name: 'Ajouter une adresse' }));
    await user.click(await screen.findByRole('button', { name: 'Annuler' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Ajouter une adresse' })).toHaveFocus(),
    );
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    await user.click(await screen.findByRole('button', { name: 'Annuler' }));
    await waitFor(() =>
      expect(within(card('Domicile')).getByRole('button', { name: /^Modifier/ })).toHaveFocus(),
    );
  });

  it('SPEC-044-02-SC08 — une position déjà enregistrée suffit à la modification', async () => {
    const user = await openPage([DOMICILE]);
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    expect(
      await screen.findByText('Une position est déjà enregistrée pour cette adresse.'),
    ).toBeInTheDocument();
    fakeApi.addresses.update.mockResolvedValue(DOMICILE);
    await user.clear(street());
    await user.type(street(), 'Rue 43');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(fakeApi.addresses.update).toHaveBeenCalledTimes(1));
    const [id, input] = fakeApi.addresses.update.mock.calls[0] as [string, Record<string, unknown>];
    expect(id).toBe('a-dom');
    expect(input).toEqual(
      expect.objectContaining({ street: 'Rue 43', recipientPhone: '+23566000001' }),
    );
    expect(input).not.toHaveProperty('coordinates');
  });

  it('SPEC-045-03-SC01 — vider les instructions en modifiant envoie `instructions: null`', async () => {
    const withNote = address({ instructions: 'Sonnez deux fois' });
    const user = await openPage([withNote]);
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    const note = await screen.findByLabelText('Instructions de livraison (facultatif)');
    expect(note).toHaveValue('Sonnez deux fois');
    fakeApi.addresses.update.mockResolvedValue({ ...withNote, instructions: null });
    await user.clear(note);
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(fakeApi.addresses.update).toHaveBeenCalledTimes(1));
    const [id, input] = fakeApi.addresses.update.mock.calls[0] as [string, Record<string, unknown>];
    expect(id).toBe('a-dom');
    expect(input).toHaveProperty('instructions', null);
  });

  it('SPEC-044-02-SC09 — aucun repère trouvé', async () => {
    const user = await openNewForm();
    // SPEC-044-02 UI: the line is announced — its live region is in the page before it appears.
    const regions = [...landmark().closest('form')!.querySelectorAll('[aria-live="polite"]')];
    expect(regions.length).toBeGreaterThan(0);
    fakeApi.landmarks.search.mockResolvedValue([]);
    await user.type(landmark(), 'Zzz');
    const line = await screen.findByText(
      'Aucun repère connu pour « Zzz » : choisissez-en un autre, ou utilisez votre position.',
    );
    expect(regions).toContain(line.closest('[aria-live="polite"]'));
  });

  it('SPEC-044-02 R3 — au clavier : aller sur une proposition n’est pas quitter le champ ; choisie, le focus revient au champ', async () => {
    const user = await openNewForm();
    fakeApi.landmarks.search.mockResolvedValue([MARCHE_CENTRAL, MARCHE_DEMBE]);
    await user.type(landmark(), 'Marché');
    const central = await screen.findByRole('button', { name: 'Marché central' });
    expect(landmark()).toHaveAttribute('aria-controls', 'landmark-suggestions');
    await user.tab();
    expect(central).toHaveFocus();
    expect(landmark()).not.toHaveAccessibleDescription(quote(NOT_PICKED));
    await user.keyboard('{Enter}');
    expect(await screen.findByText(/Repère choisi : Marché central/)).toBeInTheDocument();
    expect(landmark()).toHaveFocus();
    // No list shown: the field points to nothing.
    expect(landmark()).not.toHaveAttribute('aria-controls');
  });

  it('SPEC-044-02 R10 — la liste qui ne se recharge pas laisse le formulaire et ce qui est tapé', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    await user.click(screen.getByRole('button', { name: 'Ajouter une adresse' }));
    await user.type(await screen.findByLabelText('Quartier'), 'Klemat');
    fakeApi.addresses.list.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'offline' }),
    );
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Définir par défaut/ }));
    expect(
      await screen.findByText(
        'Impossible de mettre à jour la liste de vos adresses. Rechargez la page.',
      ),
    ).toBeInTheDocument();
    expect(quartier()).toHaveValue('Klemat');
  });

  it('SPEC-044-02-SC10 — le numéro prérempli et groupé, envoyé au format international', async () => {
    const user = await openNewForm();
    expect(phone()).toHaveValue('66 00 00 01');
    expect(screen.getByText('+235')).toBeInTheDocument();
    await user.clear(phone());
    await user.type(phone(), '99887766');
    expect(phone()).toHaveValue('99 88 77 66');
    fakeApi.addresses.create.mockResolvedValue(address({ id: 'a-new' }));
    await user.type(quartier(), 'Klemat');
    await pickMarcheCentral(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    await waitFor(() =>
      expect(fakeApi.addresses.create).toHaveBeenCalledWith(
        expect.objectContaining({ recipientPhone: '+23599887766', landmarkId: 'lm-central' }),
      ),
    );
  });

  it('SPEC-044-02-SC11 — une adresse modifiée garde son numéro, groupé', async () => {
    const user = await openPage([address({ recipientPhone: '+23599887766' })]);
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    expect(await screen.findByLabelText(/^Téléphone du destinataire/)).toHaveValue('99 88 77 66');
  });

  it('SPEC-044-02-SC12 — un numéro collé avec son indicatif', async () => {
    const user = await openNewForm();
    await user.clear(phone());
    await user.click(phone());
    await user.paste('+235 66 12 34 56');
    expect(phone()).toHaveValue('66 12 34 56');
  });

  it('SPEC-044-02-SC14 — une erreur du serveur sous son champ, en français ; tout reste', async () => {
    const user = await openNewForm();
    fakeApi.addresses.create.mockRejectedValue(
      new ApiClientError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: [{ path: 'quartier', message: 'String must contain at most 200 character(s)' }],
      }),
    );
    await user.type(quartier(), 'Klemat');
    await pickMarcheCentral(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    await waitFor(() =>
      expect(quartier()).toHaveAccessibleDescription(
        quote('Ce texte n’est pas accepté : vérifiez-le.'),
      ),
    );
    expect(document.body.textContent).not.toMatch(/String must|character|validation failed/);
    expect(quartier()).toHaveValue('Klemat');
    expect(phone()).toHaveValue('66 00 00 01');
    await user.type(quartier(), 'a');
    expect(quartier()).not.toHaveAccessibleDescription(
      quote('Ce texte n’est pas accepté : vérifiez-le.'),
    );
  });

  it('SPEC-044-02-SC15 — une autre erreur du serveur, en haut ; tout reste', async () => {
    const user = await openNewForm();
    fakeApi.addresses.create.mockRejectedValue(
      new ApiClientError({ status: 0, code: 'NETWORK', message: 'Failed to fetch' }),
    );
    await user.type(quartier(), 'Klemat');
    await pickMarcheCentral(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    expect(
      await screen.findByText(
        'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.',
      ),
    ).toBeInTheDocument();
    expect(quartier()).toHaveValue('Klemat');
  });
});

describe('SPEC-044-03 — ce qui est tapé n’est pas perdu sans le vouloir', () => {
  it('SPEC-044-03-SC01 — « Annuler » après une saisie pose la question', async () => {
    const user = await openNewForm();
    await user.type(quartier(), 'Klemat');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    const dialog = await screen.findByRole('dialog', { name: LEAVE });
    expect(
      within(dialog).getByText('Ce que vous avez tapé pour cette adresse ne sera pas enregistré.'),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Continuer la saisie' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull());
    expect(quartier()).toHaveValue('Klemat');

    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    const again = await screen.findByRole('dialog', { name: LEAVE });
    await user.click(within(again).getByRole('button', { name: 'Abandonner' }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Nouvelle adresse' })).toBeNull(),
    );
  });

  it('SPEC-044-03-SC02 — « Annuler » sans changement ferme sans question (numéro prérempli compris)', async () => {
    const user = await openPage([DOMICILE]);
    await user.click(screen.getByRole('button', { name: 'Ajouter une adresse' }));
    await user.click(await screen.findByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Nouvelle adresse' })).toBeNull();

    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    await user.click(await screen.findByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Modifier l’adresse' })).toBeNull();
  });

  it('SPEC-044-03-SC03 — revenir à la valeur d’ouverture n’est plus un changement', async () => {
    const user = await openPage([DOMICILE]);
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    await user.clear(await screen.findByLabelText('Rue (facultatif)'));
    await user.type(street(), 'Rue 43');
    await user.clear(street());
    await user.type(street(), 'Rue 42');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull();
  });

  it('SPEC-044-03-SC04 — une position prise compte comme un changement', async () => {
    const user = await openPage([DOMICILE]);
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    givePosition(9);
    await user.click(await screen.findByRole('button', { name: 'Utiliser ma position' }));
    await screen.findByText('Position enregistrée (précision ± 9 m).');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByRole('dialog', { name: LEAVE })).toBeInTheDocument();
  });

  it('SPEC-044-03-SC05 — « Modifier » une autre adresse pendant une saisie', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    await user.clear(await screen.findByLabelText('Rue (facultatif)'));
    await user.type(street(), 'Rue 43');

    await user.click(within(card('Bureau')).getByRole('button', { name: /^Modifier/ }));
    const dialog = await screen.findByRole('dialog', { name: LEAVE });
    await user.click(within(dialog).getByRole('button', { name: 'Continuer la saisie' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull());
    expect(street()).toHaveValue('Rue 43');
    expect(label()).toHaveValue('Domicile');

    await user.click(within(card('Bureau')).getByRole('button', { name: /^Modifier/ }));
    const again = await screen.findByRole('dialog', { name: LEAVE });
    await user.click(within(again).getByRole('button', { name: 'Abandonner' }));
    await waitFor(() => expect(label()).toHaveValue('Bureau'));
  });

  it('SPEC-044-03-SC06 — un lien du site pose la question ; « Abandonner » l’ouvre', async () => {
    const user = await openNewForm();
    await user.type(quartier(), 'Klemat');
    await user.click(screen.getByRole('link', { name: 'Restaurants' }));
    const dialog = await screen.findByRole('dialog', { name: LEAVE });
    expect(nav.router.push).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Continuer la saisie' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull());
    expect(quartier()).toHaveValue('Klemat');
    expect(nav.router.push).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Restaurants' }));
    const again = await screen.findByRole('dialog', { name: LEAVE });
    await user.click(within(again).getByRole('button', { name: 'Abandonner' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/restaurants'));
  });

  it('SPEC-044-03-SC06 — « Ajouter une adresse » de la barre, sur cette page : « Abandonner » ouvre un formulaire neuf ici', async () => {
    window.history.pushState({}, '', '/adresses');
    const bar = document.createElement('a');
    bar.href = '/adresses?ajout=1';
    bar.textContent = 'Ajouter une adresse (barre)';
    bar.addEventListener('click', (e) => e.preventDefault());
    document.body.appendChild(bar);
    try {
      const user = await openPage([DOMICILE]);
      await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
      await user.clear(await screen.findByLabelText('Rue (facultatif)'));
      await user.type(street(), 'Rue 43');
      await user.click(bar);
      const dialog = await screen.findByRole('dialog', { name: LEAVE });
      await user.click(within(dialog).getByRole('button', { name: 'Abandonner' }));
      expect(await screen.findByRole('heading', { name: 'Nouvelle adresse' })).toBeInTheDocument();
      expect(label()).toHaveValue('');
      expect(nav.router.push).not.toHaveBeenCalled();
    } finally {
      bar.remove();
      window.history.pushState({}, '', '/');
    }
  });

  it('SPEC-044-03 R1 — un formulaire remplacé pendant son envoi ne ferme pas le suivant', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    let answer: ((a: Address) => void) | undefined;
    fakeApi.addresses.update.mockReturnValue(new Promise<Address>((ok) => (answer = ok)));
    await user.click(within(card('Domicile')).getByRole('button', { name: /^Modifier/ }));
    await user.clear(await screen.findByLabelText('Rue (facultatif)'));
    await user.type(street(), 'Rue 43');
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(fakeApi.addresses.update).toHaveBeenCalledTimes(1));

    await user.click(within(card('Bureau')).getByRole('button', { name: /^Modifier/ }));
    const dialog = await screen.findByRole('dialog', { name: LEAVE });
    await user.click(within(dialog).getByRole('button', { name: 'Abandonner' }));
    await waitFor(() => expect(label()).toHaveValue('Bureau'));
    await user.type(quartier(), 'Chagoua');

    // The first form's answer comes now: its save reloads the list, and nothing else.
    await act(() => {
      answer?.(DOMICILE);
      return Promise.resolve();
    });
    await waitFor(() => expect(fakeApi.addresses.list).toHaveBeenCalledTimes(2));
    expect(label()).toHaveValue('Bureau');
    expect(quartier()).toHaveValue('Chagoua');
    // Still something typed: closing it asks first.
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByRole('dialog', { name: LEAVE })).toBeInTheDocument();
  });

  it('SPEC-044-03 (UI, FEAT-044-Q27) — après « Abandonner », le focus revient au bouton qui avait ouvert le formulaire', async () => {
    const user = await openNewForm();
    await user.type(quartier(), 'Klemat');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    const dialog = await screen.findByRole('dialog', { name: LEAVE });
    await user.click(within(dialog).getByRole('button', { name: 'Abandonner' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Ajouter une adresse' })).toHaveFocus(),
    );
  });

  it('SPEC-044-03-SC07 — un lien ouvert dans un autre onglet ne pose pas la question', async () => {
    const user = await openNewForm();
    await user.type(quartier(), 'Klemat');
    fireEvent.click(screen.getByRole('link', { name: 'Restaurants' }), { ctrlKey: true });
    fireEvent.click(screen.getByRole('link', { name: 'Restaurants' }), { metaKey: true });
    expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull();
    expect(quartier()).toHaveValue('Klemat');
  });

  it('SPEC-044-03-SC08 — fermer ou recharger l’onglet : l’avertissement du navigateur, seulement avec des changements', async () => {
    const user = await openNewForm();
    expect(beforeUnloadIsStopped()).toBe(false);
    await user.type(quartier(), 'Klemat');
    expect(beforeUnloadIsStopped()).toBe(true);
    fakeApi.addresses.create.mockResolvedValue(address({ id: 'a-new' }));
    await pickMarcheCentral(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Nouvelle adresse' })).toBeNull(),
    );
    expect(beforeUnloadIsStopped()).toBe(false);
  });

  it('SPEC-044-03-SC09 — après l’enregistrement, un lien ne pose plus de question', async () => {
    const user = await openNewForm();
    fakeApi.addresses.create.mockResolvedValue(address({ id: 'a-new' }));
    await user.type(quartier(), 'Klemat');
    await pickMarcheCentral(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter' }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Nouvelle adresse' })).toBeNull(),
    );
    await user.click(screen.getByRole('link', { name: 'Restaurants' }));
    expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull();
  });

  it('SPEC-044-03-SC10 — rien n’est gardé dans le navigateur', async () => {
    const user = await openNewForm();
    const before = storageSnapshot();
    await user.type(quartier(), 'Klemat');
    await user.type(street(), 'Rue 7');
    expect(storageSnapshot()).toBe(before);
  });
});

describe('SPEC-044-04 — la liste des adresses', () => {
  it('SPEC-044-04-SC01 — « À compléter » et ce qui manque ; une adresse complète n’a ni l’un ni l’autre', async () => {
    await openPage([DOMICILE, BUREAU]);
    const bureau = card('Bureau');
    expect(within(bureau).getByText('À compléter')).toBeInTheDocument();
    expect(
      within(bureau).getByText('Manque : le quartier, un repère ou la position, le téléphone'),
    ).toBeInTheDocument();
    // « Manque : … » under its address (SPEC-044-04, Après 1).
    expectInOrder(bureau, [
      'Bureau',
      'Aucun détail de rue renseigné',
      'Manque : le quartier, un repère ou la position, le téléphone',
    ]);
    const domicile = card('Domicile');
    expect(within(domicile).queryByText('À compléter')).toBeNull();
    expect(within(domicile).queryByText(/^Manque :/)).toBeNull();
  });

  it('SPEC-044-04-SC02 — un seul manque', async () => {
    await openPage([address({ recipientPhone: null })]);
    const domicile = card('Domicile');
    expect(within(domicile).getByText('À compléter')).toBeInTheDocument();
    expect(within(domicile).getByText('Manque : le téléphone')).toBeInTheDocument();
  });

  it('SPEC-044-04-SC03 — « Modifier » ouvre une adresse « À compléter » avec ses manques signalés', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Modifier/ }));
    await screen.findByRole('heading', { name: 'Modifier l’adresse' });
    expect(quartier()).toHaveAccessibleDescription(quote(NO_QUARTIER));
    expect(landmark()).toHaveAccessibleDescription(quote(NO_PLACE));
    expect(phone()).toHaveAccessibleDescription(quote(NO_PHONE));
    expect(screen.getByRole('region', { name: '3 points à corriger' })).toBeInTheDocument();
    await waitFor(() => expect(quartier()).toHaveFocus());
    expect(phone()).toHaveValue('');
    await user.type(quartier(), 'Klemat');
    expect(quartier()).not.toHaveAccessibleDescription(quote(NO_QUARTIER));
  });

  it('SPEC-044-04-SC05 — « Supprimer » demande d’abord ; « Annuler » ne change rien', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    const remove = within(card('Bureau')).getByRole('button', { name: /^Supprimer/ });
    await user.click(remove);
    const dialog = await screen.findByRole('dialog', { name: REMOVE });
    expect(
      within(dialog).getByText('« Bureau » sera retirée de vos adresses.'),
    ).toBeInTheDocument();
    expect(fakeApi.addresses.remove).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: REMOVE })).toBeNull());
    expect(fakeApi.addresses.remove).not.toHaveBeenCalled();
    expect(card('Bureau')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(card('Bureau')).getByRole('button', { name: /^Supprimer/ })).toHaveFocus(),
    );
  });

  it('SPEC-044-04-SC06 — « Supprimer » confirmé : une requête, la liste rechargée', async () => {
    fakeApi.addresses.list.mockResolvedValueOnce([DOMICILE, BUREAU]).mockResolvedValue([DOMICILE]);
    const user = userEvent.setup();
    render(<AdressesPage />);
    await screen.findByText('Bureau');
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Supprimer/ }));
    const dialog = await screen.findByRole('dialog', { name: REMOVE });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(screen.queryByText('Bureau', { exact: true })).toBeNull());
    expect(fakeApi.addresses.remove).toHaveBeenCalledTimes(1);
    expect(fakeApi.addresses.remove).toHaveBeenCalledWith('a-bur');
    expect(screen.queryByRole('dialog', { name: REMOVE })).toBeNull();
  });

  it('SPEC-044-04 (UI) — la carte supprimée est partie : le focus va au premier contrôle de la page', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    // The list reloads slowly, as on a slow network: the card must not wait for it.
    fakeApi.addresses.list.mockReturnValue(new Promise<Address[]>(() => {}));
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Supprimer/ }));
    const dialog = await screen.findByRole('dialog', { name: REMOVE });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: REMOVE })).toBeNull());
    expect(screen.queryByText('Bureau', { exact: true })).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Ajouter une adresse' })).toHaveFocus(),
    );
  });

  it('SPEC-044-04-SC07 — la suppression échoue : la boîte se ferme, le message en haut', async () => {
    const user = await openPage([DOMICILE, BUREAU]);
    fakeApi.addresses.remove.mockRejectedValue(
      new ApiClientError({ status: 404, code: 'NOT_FOUND', message: 'Address not found.' }),
    );
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Supprimer/ }));
    const dialog = await screen.findByRole('dialog', { name: REMOVE });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    expect(
      await screen.findByText('Cette adresse n’existe plus — la liste va se mettre à jour.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: REMOVE })).toBeNull();
  });

  it('SPEC-044-04-SC08 — supprimer l’adresse ouverte ferme le formulaire, sans « Abandonner les modifications ? »', async () => {
    fakeApi.addresses.list.mockResolvedValueOnce([DOMICILE, BUREAU]).mockResolvedValue([DOMICILE]);
    const user = userEvent.setup();
    render(<AdressesPage />);
    await screen.findByText('Bureau');
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Modifier/ }));
    await user.type(await screen.findByLabelText('Quartier'), 'K');
    await user.click(within(card('Bureau')).getByRole('button', { name: /^Supprimer/ }));
    const dialog = await screen.findByRole('dialog', { name: REMOVE });
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Modifier l’adresse' })).toBeNull(),
    );
    expect(screen.queryByRole('dialog', { name: LEAVE })).toBeNull();
  });
});
