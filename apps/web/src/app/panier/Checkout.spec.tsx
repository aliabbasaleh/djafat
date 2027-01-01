// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@djafat/sdk';
import { CHECKOUT_KEY } from '@/lib/checkout';
import {
  BUREAU,
  MAISON,
  METHOD_AIRTEL,
  METHOD_CASH,
  METHOD_TIGO,
  accountCart,
  fakeApi,
  newOrder,
  quoteFor,
  resetBrowser,
  resetFakeApi,
  signIn,
  walletPayment,
} from '@/test/fake-api';
import PanierPage from './page';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/panier',
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));
vi.mock('@/lib/realtime', () => ({ useRoomRealtime: () => 'live' }));

/** Money as the page writes it, its spaces made plain (narrow no-break spaces). */
const plain = (text: string | null | undefined) => (text ?? '').replace(/\s/g, ' ');

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.router.push.mockReset();
  signIn();
  fakeApi.cart.getCart.mockResolvedValue(accountCart(2, 2000));
  fakeApi.cart.quote.mockResolvedValue(quoteFor(2, 2000));
  fakeApi.addresses.list.mockResolvedValue([MAISON]);
});
afterEach(() => {
  resetBrowser();
});

async function renderCheckout() {
  render(<PanierPage />);
  return screen.findByRole('heading', { level: 1, name: 'Mon panier' });
}

describe('SPEC-028-01 — la page de commande', () => {
  it('SPEC-028-01-SC01 — le restaurant, les plats, « Livrer à », « Paiement » à deux choix, le récapitulatif et « Commander » ; plus d’adresses à cocher', async () => {
    await renderCheckout();

    expect(await screen.findByRole('link', { name: /Chez Fatimé/ })).toHaveAttribute(
      'href',
      '/restaurants/chez-fatime',
    );
    expect(screen.getByText('Poulet braisé')).toBeInTheDocument();
    const livrer = screen.getByRole('region', { name: 'Livrer à' });
    expect(await within(livrer).findByText('Maison · Moursal')).toBeInTheDocument();
    expect(within(livrer).getByText('Près du marché')).toBeInTheDocument();
    expect(
      within(livrer).getByRole('button', { name: 'Changer l’adresse de livraison' }),
    ).toBeInTheDocument();

    const paiement = screen.getByRole('group', { name: 'Paiement' });
    expect(within(paiement).getByRole('radio', { name: /Espèces à la livraison/ })).toBeChecked();
    expect(within(paiement).getByRole('radio', { name: /Mobile money/ })).not.toBeChecked();

    const recap = screen.getByRole('complementary', { name: 'Récapitulatif' });
    expect(plain(recap.textContent)).toContain('Sous-total4 000 FCFA');
    expect(plain(recap.textContent)).toContain('Frais de livraison1 000 FCFA');
    expect(plain(recap.textContent)).toContain('Total5 000 FCFA');
    expect(within(recap).getByRole('button', { name: 'Commander' })).toBeEnabled();

    expect(screen.queryByRole('radio', { name: /Maison/ })).toBeNull();
    expect(document.body.dataset['checkoutBar']).toBe('on');
  });

  it('SPEC-028-01-SC02 — ordinateur : le récapitulatif et « Commander » forment la colonne de droite ; les plats, « Livrer à » et « Paiement » la colonne principale (la mise en page elle-même : Chrome)', async () => {
    await renderCheckout();
    const side = screen.getByRole('complementary', { name: 'Récapitulatif' });
    const livrer = await screen.findByRole('region', { name: 'Livrer à' });
    const paiement = screen.getByRole('group', { name: 'Paiement' });
    expect(within(side).getByRole('button', { name: 'Commander' })).toBeInTheDocument();
    expect(side.contains(livrer)).toBe(false);
    expect(side.contains(paiement)).toBe(false);
    expect(within(side).queryByText('Poulet braisé')).toBeNull();
    // The main column comes first, the summary column second (the grid's order).
    expect(livrer.compareDocumentPosition(side) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('SPEC-028-01-SC03 — le dernier moyen est coché ; la ligne « Mobile money » nomme les opérateurs vus', async () => {
    window.localStorage.setItem(
      CHECKOUT_KEY,
      JSON.stringify({ payment: 'mobile_money', operators: ['Airtel Money', 'Tigo Cash'] }),
    );
    await renderCheckout();
    const paiement = screen.getByRole('group', { name: 'Paiement' });
    expect(await within(paiement).findByRole('radio', { name: /Mobile money/ })).toBeChecked();
    expect(paiement).toHaveTextContent(
      'Airtel Money, Tigo Cash — vous payez tout de suite, au numéro DJAFAT',
    );
  });

  it('SPEC-028-01-SC04 — « Changer » ouvre le panneau « Livrer à » de la barre ; la section suit l’adresse choisie', async () => {
    const user = userEvent.setup();
    const opened = vi.fn();
    window.addEventListener('djafat:open-address-panel', opened);
    await renderCheckout();

    await user.click(await screen.findByRole('button', { name: 'Changer l’adresse de livraison' }));
    expect(opened).toHaveBeenCalledTimes(1);

    fakeApi.addresses.list.mockResolvedValue([
      { ...MAISON, isDefault: false },
      { ...BUREAU, isDefault: true },
    ]);
    act(() => {
      window.dispatchEvent(new Event('djafat:addresses-changed'));
    });
    const livrer = screen.getByRole('region', { name: 'Livrer à' });
    expect(await within(livrer).findByText('Bureau · Chagoua')).toBeInTheDocument();
    window.removeEventListener('djafat:open-address-panel', opened);
  });

  it('SPEC-028-01-SC05 — sans adresse : « Ajoutez une adresse de livraison », et « Commander » désactivé', async () => {
    fakeApi.addresses.list.mockResolvedValue([]);
    await renderCheckout();
    const livrer = screen.getByRole('region', { name: 'Livrer à' });
    expect(await within(livrer).findByText('Ajoutez une adresse de livraison')).toBeInTheDocument();
    expect(within(livrer).getByRole('link', { name: 'Ajouter une adresse' })).toHaveAttribute(
      'href',
      '/adresses?ajout=1',
    );
    expect(screen.getByRole('button', { name: 'Commander' })).toBeDisabled();
  });
});

describe('SPEC-051-11 — accepter les conditions en commandant', () => {
  it('SPEC-051-11-SC02 — dans la barre de « Commander », juste sous le bouton : la phrase, et les deux textes dans un autre onglet', async () => {
    await renderCheckout();
    const button = await screen.findByRole('button', { name: 'Commander' });
    const line = screen.getByText(/^En commandant, vous acceptez les/);
    expect(plain(line.textContent)).toBe(
      'En commandant, vous acceptez les Conditions d’utilisation. À lire aussi : Confidentialité.',
    );
    // The same bar, fixed on a phone: whoever sees the button sees the line.
    expect(line.parentElement).toBe(button.parentElement?.parentElement);
    expect(button.parentElement?.nextElementSibling).toBe(line);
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

describe('SPEC-028-02 — « Commander » et payer', () => {
  it('SPEC-028-02-SC01 — espèces : la commande est créée, payée en espèces, et sa page s’ouvre', async () => {
    const user = userEvent.setup();
    const order = newOrder(Date.now());
    fakeApi.orders.create.mockResolvedValue({ status: 'created', order });
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_AIRTEL, METHOD_TIGO]);
    fakeApi.payments.create.mockResolvedValue({ status: 'created', payment: { id: 'p-cash' } });
    await renderCheckout();

    await user.click(await screen.findByRole('button', { name: 'Commander' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/commandes/o-1'));
    expect(fakeApi.orders.create).toHaveBeenCalledWith(expect.any(String), 'a-maison');
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledWith('o-1');
    expect(fakeApi.payments.create).toHaveBeenCalledWith('pay-o-1-cash', {
      orderId: 'o-1',
      providerCode: 'cash',
      methodCode: 'cash_on_delivery',
    });
    expect(JSON.parse(window.localStorage.getItem(CHECKOUT_KEY) ?? '{}')).toMatchObject({
      payment: 'cash',
      operators: ['Airtel Money', 'Tigo Cash'],
    });
  });

  it('SPEC-028-02-SC05 — espèces refusées : le message, et l’étape du mobile money sur la même page ; aucun paiement en espèces', async () => {
    const user = userEvent.setup();
    fakeApi.orders.create.mockResolvedValue({ status: 'created', order: newOrder(Date.now()) });
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_AIRTEL, METHOD_TIGO]);
    fakeApi.payments.create.mockResolvedValue(walletPayment('p-air', 'Airtel Money'));
    await renderCheckout();

    await user.click(await screen.findByRole('button', { name: 'Commander' }));
    expect(
      await screen.findByText('Le paiement à la livraison n’est pas possible pour cette commande.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Payez votre commande' }),
    ).toBeInTheDocument();
    expect(fakeApi.payments.create).not.toHaveBeenCalledWith(
      expect.stringContaining('-cash'),
      expect.anything(),
    );
    expect(nav.router.push).not.toHaveBeenCalled();
  });

  it('SPEC-028-02 R6 (FEAT-028-Q05) — `COD_LIMIT` au moment de payer : la même page propose le mobile money', async () => {
    const user = userEvent.setup();
    fakeApi.orders.create.mockResolvedValue({ status: 'created', order: newOrder(Date.now()) });
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_AIRTEL]);
    fakeApi.payments.create.mockImplementation((key: string) =>
      key.endsWith('-cash')
        ? Promise.reject(new ApiClientError({ status: 409, code: 'COD_LIMIT', message: 'cap' }))
        : Promise.resolve(walletPayment('p-air', 'Airtel Money')),
    );
    await renderCheckout();

    await user.click(await screen.findByRole('button', { name: 'Commander' }));
    expect(
      await screen.findByText('Le paiement à la livraison n’est pas possible pour cette commande.'),
    ).toBeInTheDocument();
    expect(await screen.findByText(/avec Airtel Money/)).toBeInTheDocument();
  });

  it('SPEC-028-02-SC06 — pas de mobile money : le message, et « Payer en espèces à la livraison »', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(CHECKOUT_KEY, JSON.stringify({ payment: 'mobile_money' }));
    fakeApi.orders.create.mockResolvedValue({ status: 'created', order: newOrder(Date.now()) });
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH]);
    fakeApi.payments.create.mockResolvedValue({ status: 'created', payment: { id: 'p-cash' } });
    await renderCheckout();
    expect(await screen.findByRole('radio', { name: /Mobile money/ })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Commander' }));
    expect(
      await screen.findByText('Le mobile money n’est pas disponible pour cette commande.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Payer en espèces à la livraison' }));
    await waitFor(() => expect(nav.router.push).toHaveBeenCalledWith('/commandes/o-1'));
    expect(fakeApi.payments.create).toHaveBeenCalledWith('pay-o-1-cash', expect.any(Object));
  });
});
