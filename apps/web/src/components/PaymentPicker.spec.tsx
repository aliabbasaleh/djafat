// @vitest-environment jsdom
import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, type PaymentMethodOption } from '@djafat/sdk';
import {
  PAYMENTS_KEY,
  forgetAllPayments,
  forgetPayments,
  markClaimed,
  orderClaim,
  orderPayments,
  rememberWalletPayment,
} from '@/lib/payment-memory';
import {
  METHOD_AIRTEL,
  METHOD_CASH,
  METHOD_TIGO,
  fakeApi,
  resetBrowser,
  resetFakeApi,
  signIn,
  walletPayment,
} from '@/test/fake-api';
import { PaymentPicker } from './PaymentPicker';

vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  signIn();
});
afterEach(() => {
  vi.restoreAllMocks(); // a spy left by a failed test never reaches the next one
  resetBrowser();
});

describe('SPEC-028-03 — la page d’une commande « à payer »', () => {
  it('SPEC-028-03-SC01 — chaque moyen porte une icône dessinée, aucun émoji', async () => {
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_AIRTEL, METHOD_TIGO]);
    const { container } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);

    const group = await screen.findByRole('radiogroup', { name: 'Moyen de paiement' });
    const options = screen.getAllByRole('radio');
    expect(options.map((option) => option.textContent?.trim())).toEqual([
      'Espèces à la livraisonVous payez le livreur à la réception',
      'Airtel MoneyPaiement maintenant, au numéro marchand DJAFAT',
      'Tigo CashPaiement maintenant, au numéro marchand DJAFAT',
    ]);
    for (const option of options) {
      expect(option.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    }
    expect(group.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });
});

// FEAT-045 (SPEC-045-02, F-06): « Payer autrement » on the order's page, and the payment found again
// after a reload. Every expected word comes from the spec.
describe('SPEC-045-02 — payer autrement depuis la page de la commande', () => {
  const LINK = 'Choisir un autre moyen de paiement';
  const TITLE = 'Payer autrement\u00a0?';
  const AIRTEL_REQUEST = {
    orderId: 'o-1',
    providerCode: 'airtel_money',
    methodCode: 'mobile_money',
    payerPhone: '+23566000001',
  };
  const waiting = (status = 'pending') => ({
    ...walletPayment('p-air', 'Airtel Money').payment,
    action: undefined, // `GET /payments/:id` carries no instructions
    status,
  });

  function cancelAnswer(id: string, status = 'cancelled') {
    return { status: 'created', payment: { id, orderId: 'o-1', status } };
  }

  function remembered(claimed = false) {
    rememberWalletPayment(METHOD_AIRTEL as unknown as PaymentMethodOption, {
      id: 'p-air',
      providerCode: 'airtel_money',
      key: 'k-first',
      request: AIRTEL_REQUEST,
    });
    if (claimed) markClaimed('o-1', 'p-air');
  }

  async function payWithAirtel(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole('radio', { name: /Airtel Money/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    return screen.findByText('Payer avec Airtel Money');
  }

  async function confirmChange(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    return dialog;
  }

  beforeEach(() => {
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_AIRTEL, METHOD_TIGO]);
    fakeApi.payments.create.mockImplementation((_key: string, input: { providerCode: string }) =>
      Promise.resolve(
        input.providerCode === 'tigo_cash'
          ? walletPayment('p-tigo', 'Tigo Cash')
          : walletPayment('p-air', 'Airtel Money'),
      ),
    );
    fakeApi.payments.cancel.mockImplementation((_key: string, id: string) =>
      Promise.resolve(cancelAnswer(id)),
    );
  });

  it('SPEC-045-02-SC07 — du paiement affiché aux moyens relus : le paiement annulé, puis « Comment voulez-vous payer ? »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    expect(fakeApi.payments.create).toHaveBeenCalledWith(expect.any(String), {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air']);

    // Cash refused meanwhile (SPEC-045-02 R3): the page offers what was read again.
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_AIRTEL, METHOD_TIGO]);
    await confirmChange(user);

    expect(await screen.findByText('Comment voulez-vous payer ?')).toBeInTheDocument();
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(2);
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.cancel).toHaveBeenCalledWith(
      expect.stringMatching(/^cancel-p-air-/),
      'p-air',
    );
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual([
      'Airtel MoneyPaiement maintenant, au numéro marchand DJAFAT',
      'Tigo CashPaiement maintenant, au numéro marchand DJAFAT',
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(orderPayments('o-1').payments).toEqual([]);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  it('SPEC-045-02 R7 — la mémoire garde la clé et la demande envoyée, le numéro qui paye compris', async () => {
    const user = userEvent.setup();
    fakeApi.payments.methodsForOrder.mockResolvedValue([
      METHOD_CASH,
      {
        ...METHOD_AIRTEL,
        capabilities: { matchedByTransferReceipt: true, requiresPayerPhone: true },
      },
    ]);
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    const [sentKey, sent] = fakeApi.payments.create.mock.calls[0] as [string, unknown];
    const [kept] = orderPayments('o-1').payments;
    expect(sent).toEqual({ ...AIRTEL_REQUEST, payerPhone: '+23566555407' });
    expect(kept).toEqual({
      id: 'p-air',
      providerCode: 'airtel_money',
      key: sentKey,
      request: sent,
    });
  });

  it('SPEC-045-02 R2 — « Garder » : rien n’est envoyé, le paiement reste affiché', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    expect(
      within(dialog).getByText(
        'Si vous avez déjà envoyé l’argent, ne changez pas : indiquez plutôt le numéro de transaction.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    expect(screen.getByText('Payer avec Airtel Money')).toBeInTheDocument();
  });

  it('SPEC-045-02-SC08 — après un rechargement, le paiement en attente retrouvé : la même demande rejouée, aucun nouveau', async () => {
    remembered();
    fakeApi.payments.get.mockResolvedValue(waiting());
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);

    expect(await screen.findByText('Payer avec Airtel Money')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Envoyez 5 000 FCFA au +235 60 00 00 10 (DJAFAT) avec Airtel Money, puis indiquez le numéro de transaction reçu par SMS.',
      ),
    ).toBeInTheDocument();
    expect(fakeApi.payments.get).toHaveBeenCalledWith('p-air');
    expect(fakeApi.payments.create).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.create).toHaveBeenCalledWith('k-first', AIRTEL_REQUEST);
    expect(screen.getByRole('button', { name: "J'ai payé" })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
  });

  it('SPEC-045-02 R1, R8 — retrouvé après « J’ai payé » : « Vérification en cours… », sans le lien', async () => {
    remembered(true);
    fakeApi.payments.get.mockResolvedValue(waiting());
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    expect(
      await screen.findByText(
        'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert. Cette page se met à jour toute seule.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  // Review FEAT-045 #2: Airtel declared paid in the cart, then Tigo checked — Tigo shown last here.
  it('SPEC-045-02 R1 — un autre paiement de la commande déclaré payé : sans le lien, rien n’est annulé', async () => {
    remembered(true);
    rememberWalletPayment(METHOD_TIGO as unknown as PaymentMethodOption, {
      id: 'p-tigo',
      providerCode: 'tigo_cash',
      key: 'k-tigo',
      request: { orderId: 'o-1', providerCode: 'tigo_cash', methodCode: 'mobile_money' },
    });
    fakeApi.payments.get.mockResolvedValue({
      ...walletPayment('p-tigo', 'Tigo Cash').payment,
      action: undefined,
      status: 'pending',
    });
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);

    expect(await screen.findByText('Payer avec Tigo Cash')).toBeInTheDocument();
    expect(fakeApi.payments.get).toHaveBeenCalledWith('p-tigo');
    expect(
      screen.getByText(
        'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert. Cette page se met à jour toute seule.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  it('SPEC-045-02 UI — le changement fait : le focus sur « Comment voulez-vous payer ? »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    await confirmChange(user);
    const title = await screen.findByText('Comment voulez-vous payer ?');
    await waitFor(() => expect(title).toHaveFocus());
  });

  it('SPEC-045-02 R3.3 — plus aucun moyen après le changement : « Aucun moyen de paiement n’est disponible pour cette commande. »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.methodsForOrder.mockResolvedValue([]);
    await confirmChange(user);
    expect(
      await screen.findByText('Aucun moyen de paiement n’est disponible pour cette commande.'),
    ).toBeInTheDocument();
    expect(fakeApi.payments.cancel).toHaveBeenCalledWith(
      expect.stringMatching(/^cancel-p-air-/),
      'p-air',
    );
    // UI v3 (review FEAT-045 2.5): the link is gone with its view — the focus goes to the title.
    await waitFor(() => expect(screen.getByText('Comment voulez-vous payer ?')).toHaveFocus());
  });

  // Review FEAT-045 #7: a key reused after « Garder » could stay refused (`IDEMPOTENCY_KEY_REUSED`).
  // v3 (review FEAT-045 2.3): the failure stops before the payment shown — Airtel Money was started
  // before (the cart), Tigo Cash is shown — so « Garder » keeps Tigo Cash and its link.
  it('SPEC-045-02 R5 — « Garder » après un échec : la confirmation suivante est une action neuve, avec des clés neuves', async () => {
    remembered();
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await user.click(await screen.findByRole('radio', { name: /Tigo Cash/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Payer avec Tigo Cash');
    fakeApi.payments.cancel.mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE }),
    );
    const dialog = await confirmChange(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await confirmChange(user);
    await screen.findByText('Comment voulez-vous payer ?');
    const keys = (fakeApi.payments.cancel.mock.calls as Array<[string, string]>)
      .filter(([, id]) => id === 'p-air')
      .map(([k]) => k);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^cancel-p-air-/);
    expect(keys[1]).toMatch(/^cancel-p-air-/);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('SPEC-045-02-SC09 — après un rechargement, un paiement qui n’attend plus est oublié : les moyens, comme avant', async () => {
    for (const status of ['cancelled', 'expired']) {
      remembered();
      fakeApi.payments.get.mockResolvedValue(waiting(status));
      const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
      expect(
        await screen.findByRole('radiogroup', { name: 'Moyen de paiement' }),
      ).toBeInTheDocument();
      expect(screen.getByText('Comment voulez-vous payer ?')).toBeInTheDocument();
      expect(fakeApi.payments.create).not.toHaveBeenCalled();
      expect(orderPayments('o-1').payments).toEqual([]);
      unmount();
    }
  });

  it('SPEC-045-02 R1 — après « J’ai payé » en attente, ou un montant différent, le lien disparaît', async () => {
    for (const outcome of ['pending', 'amount_mismatch'] as const) {
      const user = userEvent.setup();
      const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
      await payWithAirtel(user);
      fakeApi.payments.claimTransfer.mockResolvedValue({ outcome, payment: {} });
      await user.click(screen.getByRole('button', { name: "J'ai payé" }));
      await waitFor(() => expect(screen.queryByRole('button', { name: LINK })).toBeNull());
      expect(orderPayments('o-1').payments.at(-1)?.claimed).toBe(true);
      unmount();
      window.localStorage.removeItem('djafat.payments');
    }
  });

  it('SPEC-045-02-SC10 — payé entre-temps : rien d’autre n’est annulé ni créé, la commande relue', async () => {
    for (const paid of [
      () => Promise.resolve(cancelAnswer('p-air', 'succeeded')),
      () =>
        Promise.reject(
          new ApiClientError({ status: 409, code: 'PAYMENT_ALREADY_COMPLETED', message: 'done' }),
        ),
    ]) {
      const user = userEvent.setup();
      const onChanged = vi.fn();
      const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={onChanged} />);
      await payWithAirtel(user);
      fakeApi.payments.cancel.mockReset();
      fakeApi.payments.cancel.mockImplementationOnce(paid);
      const created = fakeApi.payments.create.mock.calls.length;
      await confirmChange(user);
      await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
      expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
      expect(fakeApi.payments.create).toHaveBeenCalledTimes(created);
      unmount();
      window.localStorage.removeItem('djafat.payments');
    }
  });

  it('SPEC-045-02-SC12 — pas de réseau : la phrase française dans la fenêtre, puis la même clé', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.cancel.mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE }),
    );
    const dialog = await confirmChange(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Connexion au serveur impossible : vérifiez votre connexion, puis réessayez.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await screen.findByText('Comment voulez-vous payer ?')).toBeInTheDocument();
    const keys = (fakeApi.payments.cancel.mock.calls as Array<[string, string]>).map(([k]) => k);
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it('SPEC-045-02 R9 — double toucher : une seule relecture, une annulation', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    let release: () => void = () => {};
    fakeApi.payments.cancel.mockImplementation(
      (_key: string, id: string) =>
        new Promise((resolve) => {
          release = () => resolve(cancelAnswer(id));
        }),
    );
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    const confirm = within(dialog).getByRole('button', { name: 'Payer autrement' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1));
    release();
    expect(await screen.findByText('Comment voulez-vous payer ?')).toBeInTheDocument();
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(2); // the page's first read, then one
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
  });

  it('SPEC-045-02 R5, R10 — « Continuer » après un réseau coupé : la phrase française, la même clé, un seul paiement', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    fakeApi.payments.create.mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE }),
    );
    await user.click(await screen.findByRole('radio', { name: /Airtel Money/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(
      await screen.findByText(
        'Connexion au serveur impossible : vérifiez votre connexion, puis réessayez.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Payer avec Airtel Money');
    const keys = (fakeApi.payments.create.mock.calls as Array<[string, unknown]>).map(([k]) => k);
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it('SPEC-045-02 R10 — jamais le texte du serveur : `COD_LIMIT`, puis une erreur 500', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    fakeApi.payments.create
      .mockRejectedValueOnce(
        new ApiClientError({ status: 409, code: 'COD_LIMIT', message: 'Cash on delivery limit' }),
      )
      .mockRejectedValueOnce(
        new ApiClientError({ status: 500, code: 'INTERNAL', message: 'Internal server error' }),
      );
    await user.click(await screen.findByRole('button', { name: 'Confirmer la commande' }));
    expect(
      await screen.findByText('Le paiement à la livraison n’est pas possible pour cette commande.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirmer la commande' }));
    expect(
      await screen.findByText('Le paiement n’a pas pu être lancé. Réessayez dans un instant.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Cash on delivery|Internal server error/)).toBeNull();
  });

  // FEAT-045 second review (SPEC-045-02 v3).
  const VERIFYING =
    'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert. Cette page se met à jour toute seule.';
  const STOPPED =
    'Le changement de moyen de paiement s’est arrêté en route : choisissez de nouveau comment payer.';
  const GONE = 'Ce paiement n’attend plus : choisissez de nouveau comment payer.';
  const network = () =>
    new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE });

  /** Another tab of this browser writes the memory: this one only hears `storage`. */
  function otherTab(write: () => void) {
    act(() => {
      write();
      window.dispatchEvent(new StorageEvent('storage', { key: PAYMENTS_KEY }));
    });
  }

  /** UI v3: « Vérification en cours… » has the focus — never the page's body. */
  async function focusOnVerifying() {
    await waitFor(() => {
      expect(document.activeElement).not.toBe(document.body);
      expect(document.activeElement?.textContent).toBe(VERIFYING);
    });
  }

  /** « J’ai payé », answered when the test says so. */
  function claimAnsweredLater() {
    let answer: (value: unknown) => void = () => {};
    fakeApi.payments.claimTransfer.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    return (outcome: 'pending' | 'amount_mismatch') =>
      act(async () => {
        answer({ outcome, payment: { id: 'p-air' } });
        await Promise.resolve();
      });
  }

  // Review FEAT-045 2.1: « J'ai payé » answered before in this browser, the payment kept not shown again.
  it('SPEC-045-02 R1 — déjà déclaré payé, le paiement gardé illisible : Tigo Cash choisi ensuite, toujours sans le lien', async () => {
    remembered(true);
    fakeApi.payments.get.mockRejectedValue(network());
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await user.click(await screen.findByRole('radio', { name: /Tigo Cash/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByText('Payer avec Tigo Cash')).toBeInTheDocument();
    expect(fakeApi.payments.get).toHaveBeenCalledWith('p-air');
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  it('SPEC-045-02 R1 — déjà déclaré payé, son moyen n’est plus proposé : Tigo Cash choisi ensuite, toujours sans le lien', async () => {
    remembered(true);
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_TIGO]);
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await user.click(await screen.findByRole('radio', { name: /Tigo Cash/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByText('Payer avec Tigo Cash')).toBeInTheDocument();
    expect(fakeApi.payments.get).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  // Review FEAT-045 M1: the answer may say that the money was sent — no change while it is awaited.
  it('SPEC-045-02-SC17 — « J’ai payé » qui attend sa réponse : pas de lien ; répondu « en attente », aucune annulation', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    await answer('pending');
    expect(await screen.findByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(1); // the page's first read only
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  // FEAT-045-Q35: « J'ai payé » never leaves while the window is open, and the window never opens
  // while it waits (above) — a change and a claim never overlap.
  it('SPEC-045-02-SC17 — la fenêtre ouverte : « J’ai payé » derrière elle ne part pas ; « Payer autrement » fait le changement', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    const claimButton = screen.getByRole('button', { name: "J'ai payé" });
    expect(claimButton).toBeDisabled();
    fireEvent.click(claimButton); // a tap that reaches it behind the window
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Comment voulez-vous payer ?')).toBeInTheDocument();
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
  });

  // Review FEAT-045 M2: « J'ai payé » answered in another tab of this browser counts too.
  it('SPEC-045-02-SC17 — « J’ai payé » répondu dans un autre onglet : le lien touché n’ouvre rien, « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    markClaimed('o-1', 'p-air'); // the other tab's « J’ai payé », answered « en attente »
    await user.click(screen.getByRole('button', { name: LINK }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    await focusOnVerifying(); // UI v3: the link touched has gone
  });

  it('SPEC-045-02-SC17 — « J’ai payé » répondu dans un autre onglet pendant l’avertissement : « Payer autrement » ferme la fenêtre, rien n’est envoyé', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    markClaimed('o-1', 'p-air');
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.getByText('Payer avec Airtel Money')).toBeInTheDocument();
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    await focusOnVerifying(); // UI v3: the window's link has gone
  });

  it('SPEC-045-02-SC17 — « J’ai payé » répondu dans un autre onglet : le lien disparaît aussi de celui-ci', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const user = userEvent.setup();
    const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();

    // Gone with the page: every `storage` listener it added is removed.
    unmount();
    const listeners = (spy: typeof added) =>
      spy.mock.calls.filter(([type]) => type === 'storage').map(([, listener]) => listener);
    expect(listeners(added)).not.toHaveLength(0);
    for (const listener of listeners(added)) expect(listeners(removed)).toContain(listener);
    added.mockRestore();
    removed.mockRestore();
  });

  // Review FEAT-045 M3: the payment shown, forgotten by another tab, is no longer shown as waiting.
  it('SPEC-045-02-SC18 — le paiement montré, oublié par un autre onglet : les moyens, la phrase sous le titre ; « Continuer » en crée un nouveau', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    // The other tab's reload found it no longer waiting (R8): forgotten there.
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText('Comment voulez-vous payer ?')).toBeInTheDocument();
    expect(screen.getByText(GONE)).toBeInTheDocument();
    expect(screen.queryByText('Payer avec Airtel Money')).toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Payer avec Airtel Money');
    const keys = (fakeApi.payments.create.mock.calls as Array<[string, unknown]>).map(([k]) => k);
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
    expect(screen.queryByText(GONE)).toBeNull();
  });

  // Review FEAT-045 2.3: after a stop midway, « Garder » never shows again a payment perhaps cancelled.
  it('SPEC-045-02-SC16 — arrêté en route sur le paiement montré, puis « Garder » : les moyens et la phrase, sans « J’ai payé » ; le paiement reste gardé', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await confirmChange(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    const title = await screen.findByText('Comment voulez-vous payer ?');
    expect(screen.getByText(STOPPED)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: "J'ai payé" })).toBeNull();
    expect(screen.queryByText('Payer avec Airtel Money')).toBeNull();
    expect(screen.getByRole('radiogroup', { name: 'Moyen de paiement' })).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveFocus());
    // Without a clear answer: still remembered, for a later change to cancel.
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air']);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  // v3: cancelled meanwhile (another tab), the payment answers 409 to « J’ai payé ».
  it('SPEC-045-02 R10 — « J’ai payé » refusé, le paiement n’attend plus : la phrase française, jamais celle du serveur', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.claimTransfer.mockRejectedValue(
      new ApiClientError({
        status: 409,
        code: 'PAYMENT_INVALID_STATE',
        message: 'Only a pending mobile money payment can be matched to a transfer.',
      }),
    );
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(
      await screen.findByText(
        'Ce paiement n’attend plus de transfert. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Only a pending/)).toBeNull();
  });

  // Verification of the second review's corrections (FEAT-045): the money sent wins over a stopped
  // change (R1 v3); a payment found finished never gives its key again (R5 v3).
  it('SPEC-045-02-SC17 — arrêté en route, puis « J’ai payé » répondu dans un autre onglet : « Garder » ou « Payer autrement » gardent le paiement et « Vérification en cours… », sans les moyens', async () => {
    for (const close of ['Garder', 'Payer autrement'] as const) {
      const user = userEvent.setup();
      const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
      await payWithAirtel(user);
      fakeApi.payments.cancel.mockClear();
      fakeApi.payments.cancel.mockRejectedValueOnce(network());
      const dialog = await confirmChange(user);
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
      otherTab(() => markClaimed('o-1', 'p-air'));
      await user.click(within(dialog).getByRole('button', { name: close }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

      expect(screen.getByText('Payer avec Airtel Money')).toBeInTheDocument();
      expect(screen.getByText(VERIFYING)).toBeInTheDocument();
      expect(screen.queryByRole('radiogroup', { name: 'Moyen de paiement' })).toBeNull();
      expect(screen.queryByText(STOPPED)).toBeNull();
      expect(screen.queryByRole('button', { name: LINK })).toBeNull();
      await focusOnVerifying();
      expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
      // What the stopped attempt sent is still settled: a change counted, the declared payment kept.
      expect(orderPayments('o-1').payments.map((p) => [p.id, p.claimed])).toEqual([
        ['p-air', true],
      ]);
      expect(orderPayments('o-1').changes).toBe(1);
      unmount();
      window.localStorage.removeItem(PAYMENTS_KEY);
    }
  });

  it('SPEC-045-02 UI — le focus sur le lien quand « J’ai payé » est répondu dans un autre onglet : il va à « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    screen.getByRole('button', { name: LINK }).focus();
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    await focusOnVerifying();
  });

  it('SPEC-045-02 R1 — « J’ai payé » répondu dans un autre onglet pendant que la page propose les moyens : le paiement choisi ensuite, sans le lien ni « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await screen.findByRole('radiogroup', { name: 'Moyen de paiement' });
    otherTab(() => remembered(true)); // Airtel Money declared paid there
    await user.click(screen.getByRole('radio', { name: /Tigo Cash/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    expect(await screen.findByText('Payer avec Tigo Cash')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(screen.queryByText(VERIFYING)).toBeNull(); // nothing was declared for this one
  });

  it('SPEC-045-02-SC18 — la fenêtre ouverte sur le paiement qu’un autre onglet oublie : elle se ferme, les moyens et la phrase, le focus sur le titre', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    await user.click(screen.getByRole('button', { name: LINK }));
    await screen.findByRole('dialog', { name: TITLE });
    otherTab(() => forgetPayments('o-1', ['p-air']));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const title = screen.getByText('Comment voulez-vous payer ?');
    expect(screen.getByText(GONE)).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    await waitFor(() => expect(title).toHaveFocus());
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  it('SPEC-045-02-SC18 — le focus dans le paiement qu’un autre onglet oublie : il va au titre « Comment voulez-vous payer ? »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    await user.click(screen.getByLabelText("Numéro de transaction (dans le SMS de l'opérateur)"));
    otherTab(() => forgetPayments('o-1', ['p-air']));
    await waitFor(() => expect(screen.getByText('Comment voulez-vous payer ?')).toHaveFocus());
  });

  it('SPEC-045-02 R5, R8 — après un rechargement, le paiement qui n’attend plus compte un changement : sa clé ne sert plus dans le panier', async () => {
    remembered();
    fakeApi.payments.get.mockResolvedValue(waiting('cancelled'));
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await screen.findByRole('radiogroup', { name: 'Moyen de paiement' });
    expect(orderPayments('o-1').payments).toEqual([]);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  // Verification of these corrections (FEAT-045-Q34): « J'ai payé » waiting when the window closes,
  // its answer kept for the other tabs, the methods after a declaration, the focus, the count.
  const MISMATCH = 'Le montant reçu ne correspond pas au total. Contactez le support DJAFAT.';
  const REFUSED =
    'Ce paiement n’attend plus de transfert. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.';

  /** « J’ai payé » refused when the test says so: the payment no longer waits. */
  function claimRefusedLater() {
    let refuse: (err: unknown) => void = () => {};
    fakeApi.payments.claimTransfer.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          refuse = reject;
        }),
    );
    return () =>
      act(async () => {
        refuse(
          new ApiClientError({
            status: 409,
            code: 'PAYMENT_INVALID_STATE',
            message: 'Only a pending mobile money payment can be matched to a transfer.',
          }),
        );
        await Promise.resolve();
      });
  }

  // FEAT-045-Q35 (rewritten: « J'ai payé » no longer leaves behind the window, so the stopped
  // attempt is settled as SC16 says, and a claim answered later finds the window closed).
  it('SPEC-045-02-SC16 — arrêté en route : « J’ai payé » derrière la fenêtre ne part pas ; « Garder », les moyens et la phrase de l’arrêt, rien de déclaré', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await confirmChange(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    const claimButton = screen.getByRole('button', { name: "J'ai payé" });
    expect(claimButton).toBeDisabled();
    fireEvent.click(claimButton);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const title = await screen.findByText('Comment voulez-vous payer ?');
    expect(screen.getByText(STOPPED)).toBeInTheDocument();
    expect(screen.queryByText('Payer avec Airtel Money')).toBeNull();
    await waitFor(() => expect(title).toHaveFocus());
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
    // Nothing declared: the payment without a clear answer stays, for a later change to cancel.
    expect(orderPayments('o-1').payments.map((p) => [p.id, p.claimed])).toEqual([
      ['p-air', undefined],
    ]);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  it('SPEC-045-02 R10 — la fenêtre fermée, « J’ai payé » repart ; refusé, la phrase du refus sur le paiement, qui reste avec son lien', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    const refuse = claimRefusedLater();
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(fakeApi.payments.claimTransfer).toHaveBeenCalledTimes(1);
    await refuse();
    expect(await screen.findByText(REFUSED)).toBeInTheDocument();
    expect(screen.getByText('Payer avec Airtel Money')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Moyen de paiement' })).toBeNull();
  });

  it('SPEC-045-02-SC18, R10 — oublié par un autre onglet pendant un changement qui échoue : « Payer autrement » de nouveau relit les moyens et ferme la fenêtre', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    let fail: (err: unknown) => void = () => {};
    fakeApi.payments.cancel.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          fail = reject;
        }),
    );
    const dialog = await confirmChange(user);
    await waitFor(() => expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1));
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument(); // busy: it stays
    await act(async () => {
      fail(network());
      await Promise.resolve();
    });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    // The page's first read, then one per attempt; forgotten there, nothing more to cancel.
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(3);
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByText('Comment voulez-vous payer ?')).toHaveFocus());
  });

  it('SPEC-045-02 R1 — « J’ai payé » répondu dans un autre onglet pendant que la page propose les moyens : « Vérification en cours… », sans les espèces', async () => {
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await screen.findByRole('radiogroup', { name: 'Moyen de paiement' });
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    otherTab(() => remembered(true)); // Airtel Money declared paid there
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual([
      'Airtel MoneyPaiement maintenant, au numéro marchand DJAFAT',
      'Tigo CashPaiement maintenant, au numéro marchand DJAFAT',
    ]);
    expect(screen.queryByRole('button', { name: 'Confirmer la commande' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled();
  });

  it('SPEC-045-02 R1 — déjà déclaré payé, le paiement pas remontré : « Vérification en cours… » ; rien à choisir quand il ne reste que les espèces', async () => {
    remembered(true);
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_TIGO]);
    const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await screen.findByRole('radiogroup', { name: 'Moyen de paiement' });
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual([
      'Tigo CashPaiement maintenant, au numéro marchand DJAFAT',
    ]);
    unmount();
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH]);
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    expect(await screen.findByText(VERIFYING)).toBeInTheDocument();
    expect(screen.getByText('Comment voulez-vous payer ?')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByRole('button', { name: /Confirmer la commande|Continuer/ })).toBeNull();
    expect(
      screen.queryByText('Aucun moyen de paiement n’est disponible pour cette commande.'),
    ).toBeNull();
  });

  it('SPEC-028-02 R5, SPEC-045-02 R1 — « montant différent » répondu dans un autre onglet, puis après un rechargement : la phrase du support, jamais « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    otherTab(() => markClaimed('o-1', 'p-air', Date.now(), 'amount_mismatch'));
    expect(screen.getByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    unmount();
    fakeApi.payments.get.mockResolvedValue(waiting());
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    expect(await screen.findByText('Payer avec Airtel Money')).toBeInTheDocument();
    expect(screen.getByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
  });

  it('SPEC-045-02-SC18 — après « J’ai payé » répondu dans un autre onglet, le paiement oublié ailleurs reste : « Vérification en cours… », sans les moyens', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    otherTab(() => markClaimed('o-1', 'p-air'));
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText('Payer avec Airtel Money')).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByText(GONE)).toBeNull();
    expect(screen.queryByRole('radiogroup', { name: 'Moyen de paiement' })).toBeNull();
  });

  it('SPEC-045-02 R5, R8 — lu deux fois au chargement (la vérification de React en développement) : un seul changement compté', async () => {
    remembered();
    fakeApi.payments.get.mockResolvedValue(waiting('cancelled'));
    render(
      <StrictMode>
        <PaymentPicker orderId="o-1" onChanged={vi.fn()} />
      </StrictMode>,
    );
    await screen.findByRole('radiogroup', { name: 'Moyen de paiement' });
    await waitFor(() => expect(fakeApi.payments.get).toHaveBeenCalledTimes(2));
    expect(orderPayments('o-1').payments).toEqual([]);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  it('SPEC-045-02 UI — le paiement oublié par un autre onglet : un focus hors du paiement, ailleurs dans la page ou nulle part, ne bouge pas', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">ailleurs</button>
        <PaymentPicker orderId="o-1" onChanged={vi.fn()} />
      </>,
    );
    await payWithAirtel(user);
    (document.activeElement as HTMLElement | null)?.blur();
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(document.activeElement).toBe(document.body);

    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Payer avec Airtel Money');
    const elsewhere = screen.getByRole('button', { name: 'ailleurs' });
    elsewhere.focus();
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(elsewhere).toHaveFocus();
  });

  it('SPEC-045-02-SC17 — arrêté en route (Airtel Money annulé, Tigo Cash montré sans réponse), Tigo Cash déclaré payé dans un autre onglet, puis « Garder » : l’annulé oublié, le déclaré gardé', async () => {
    remembered(); // Airtel Money started before (the cart)
    fakeApi.payments.get.mockRejectedValue(network()); // R8 cannot read it: the methods
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await user.click(await screen.findByRole('radio', { name: /Tigo Cash/ }));
    await user.click(screen.getByRole('button', { name: 'Continuer' }));
    await screen.findByText('Payer avec Tigo Cash');
    fakeApi.payments.cancel.mockImplementation((_key: string, id: string) =>
      id === 'p-tigo' ? Promise.reject(network()) : Promise.resolve(cancelAnswer(id)),
    );
    const dialog = await confirmChange(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    otherTab(() => markClaimed('o-1', 'p-tigo'));
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('Payer avec Tigo Cash')).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(orderPayments('o-1').payments.map((p) => [p.id, p.claimed])).toEqual([['p-tigo', true]]);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  // FEAT-045-Q35 (rewritten): « J'ai payé » behind the window does not leave — its link stays.
  it('SPEC-045-02 UI — « J’ai payé » derrière la fenêtre ne part pas : « Garder », le focus revient au lien ; « J’ai payé » ensuite, sa réponse', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: LINK }));
    const dialog = await screen.findByRole('dialog', { name: TITLE });
    fireEvent.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(screen.getByRole('button', { name: LINK })).toHaveFocus());
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    await answer('pending');
    expect(await screen.findByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  it('SPEC-045-02-SC17 — arrêté en route, déclaré payé dans un autre onglet, la fenêtre fermée par Échap : le paiement, « Vérification en cours… » et le focus dessus', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await confirmChange(user);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    otherTab(() => markClaimed('o-1', 'p-air'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText('Payer avec Airtel Money')).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).toBeNull();
    await focusOnVerifying();
  });

  // Fourth verification of these corrections (FEAT-045-Q35): the latest answer, in every tab.
  it('SPEC-028-02 R5, SPEC-045-02 R1 — une réponse plus récente dans un autre onglet se dit ici aussi ; la mémoire oubliée là-bas n’y change rien', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    // « J'ai payé » again there (with the SMS's number), answered « montant différent ».
    otherTab(() => markClaimed('o-1', 'p-air', Date.now(), 'amount_mismatch'));
    expect(screen.getByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
    // « Déconnexion » there: the memory gone as a whole, what was said here stays.
    otherTab(() => forgetAllPayments());
    expect(screen.getByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  it('SPEC-028-02 R5, SPEC-045-02 R1, R7 — « montant différent » répondu ici : la phrase du support, gardée en mémoire ; « en attente » répondu ensuite ailleurs, « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    await answer('amount_mismatch');
    expect(await screen.findByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
    expect(orderClaim('o-1')).toBe('amount_mismatch'); // what the other tabs and a reload read
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByText(MISMATCH)).toBeNull();
  });

  it('SPEC-045-02 R1 — « J’ai payé » sans réponse ici, puis répondu dans un autre onglet : « Vérification en cours… », l’erreur d’avant s’en va', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.claimTransfer.mockRejectedValueOnce(network());
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(await screen.findByText(NETWORK_MESSAGE)).toBeInTheDocument();
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByText(NETWORK_MESSAGE)).toBeNull();
  });

  it('SPEC-045-02 R1, UI — les espèces cochées et le focus dessus, déclaré payé dans un autre onglet : Airtel Money coché, le focus sur « Comment voulez-vous payer ? »', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    const cash = await screen.findByRole('radio', { name: /Espèces à la livraison/ });
    await user.click(cash);
    expect(cash).toHaveAttribute('aria-checked', 'true');
    expect(cash).toHaveFocus();
    otherTab(() => remembered(true)); // Airtel Money declared paid there
    expect(screen.queryByRole('radio', { name: /Espèces à la livraison/ })).toBeNull();
    expect(screen.getByRole('radio', { name: /Airtel Money/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('radio', { name: /Tigo Cash/ })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled();
    await waitFor(() => expect(screen.getByText('Comment voulez-vous payer ?')).toHaveFocus());
  });

  it('SPEC-045-02 R1 — « J’ai payé » répondu ici, puis de nouveau sans réponse : un signal d’un autre onglet sans réponse nouvelle laisse l’erreur et la réponse', async () => {
    const user = userEvent.setup();
    render(<PaymentPicker orderId="o-1" onChanged={vi.fn()} />);
    await payWithAirtel(user);
    fakeApi.payments.claimTransfer.mockResolvedValueOnce({
      outcome: 'pending',
      payment: { id: 'p-air' },
    });
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(await screen.findByText(VERIFYING)).toBeInTheDocument();
    // « J'ai payé » again (with the SMS's number): no answer this time.
    fakeApi.payments.claimTransfer.mockRejectedValueOnce(network());
    await user.click(screen.getByRole('button', { name: "J'ai payé" }));
    expect(await screen.findByText(NETWORK_MESSAGE)).toBeInTheDocument();
    // Another order of this browser, written there: this order's answer has not changed.
    otherTab(() =>
      rememberWalletPayment(METHOD_TIGO as unknown as PaymentMethodOption, {
        id: 'p-other',
        providerCode: 'tigo_cash',
        key: 'k-other',
        request: { orderId: 'o-2', providerCode: 'tigo_cash', methodCode: 'mobile_money' },
      }),
    );
    expect(screen.getByText(NETWORK_MESSAGE)).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
  });
});
