// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, NETWORK_MESSAGE, type Order, type PaymentMethodOption } from '@djafat/sdk';
import {
  PAYMENTS_KEY,
  countChange,
  forgetAllPayments,
  forgetPayments,
  markClaimed,
  orderClaim,
  orderPayments,
  rememberWalletPayment,
} from '@/lib/payment-memory';
import type { NextStep } from '@/lib/checkout';
import {
  METHOD_AIRTEL,
  METHOD_CASH,
  METHOD_TIGO,
  fakeApi,
  newOrder,
  resetBrowser,
  resetFakeApi,
  signIn,
  walletPayment,
} from '@/test/fake-api';
import { MobileMoneyStep } from './MobileMoneyStep';

const realtime = vi.hoisted(() => ({ onChange: null as null | (() => void | Promise<void>) }));
vi.mock('@/lib/realtime', () => ({
  useRoomRealtime: (_room: string | null, onChange: () => void | Promise<void>) => {
    realtime.onChange = onChange;
    return 'live';
  },
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const NOW = new Date('2026-12-06T12:00:00.000Z').getTime();

/** What `POST /payments/:id/cancel` answers (SPEC-045-02 R4). */
function cancelAnswer(id: string, status = 'cancelled') {
  return {
    status: 'created',
    payment: {
      id,
      orderId: 'o-1',
      providerCode: id === 'p-tigo' ? 'tigo_cash' : 'airtel_money',
      methodCode: 'mobile_money',
      status,
      amount: { minor: '5000', currency: 'XAF' },
      providerRef: null,
    },
  };
}
const wallets: PaymentMethodOption[] = [METHOD_AIRTEL, METHOD_TIGO];

function renderStep(
  step: Exclude<NextStep, { kind: 'pay-cash' }> = {
    kind: 'mobile-money',
    wallets,
    cashRefused: false,
    cash: METHOD_CASH,
  },
) {
  const props = {
    order: newOrder(NOW) as unknown as Order,
    step,
    skewMs: 0,
    memory: { payment: 'mobile_money' as const },
    onRemember: vi.fn(),
    onPaid: vi.fn(),
    onExpired: vi.fn(),
  };
  render(<MobileMoneyStep {...props} />);
  return props;
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  signIn();
  realtime.onChange = null;
  vi.spyOn(Date, 'now').mockReturnValue(NOW);
  fakeApi.payments.create.mockImplementation((key: string) =>
    Promise.resolve(
      key.endsWith('tigo_cash')
        ? walletPayment('p-tigo', 'Tigo Cash')
        : walletPayment('p-air', 'Airtel Money'),
    ),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  resetBrowser();
});

describe('SPEC-028-02 — « Payez votre commande »', () => {
  it('SPEC-028-02-SC02 — le temps qui reste, l’opérateur coché, les instructions du serveur ; « J’ai payé » payé ouvre la commande', async () => {
    const user = userEvent.setup();
    const props = renderStep();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Payez votre commande' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Commande DJF-1001')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('Il reste 15:00 pour payer');
    expect(screen.getByRole('radio', { name: 'Airtel Money' })).toBeChecked();
    expect(
      await screen.findByText(
        'Envoyez 5 000 FCFA au +235 60 00 00 10 (DJAFAT) avec Airtel Money, puis indiquez le numéro de transaction reçu par SMS.',
      ),
    ).toBeInTheDocument();
    expect(fakeApi.payments.create).toHaveBeenCalledWith('pay-o-1-airtel_money', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(props.onRemember).toHaveBeenCalledWith({
      payment: 'mobile_money',
      operator: 'airtel_money',
      operators: ['Airtel Money', 'Tigo Cash'],
    });

    fakeApi.payments.claimTransfer.mockResolvedValue({ outcome: 'paid', payment: { id: 'p-air' } });
    await user.type(
      screen.getByRole('textbox', { name: 'Numéro de transaction (dans le SMS de l’opérateur)' }),
      'CI251206.1200.A00001',
    );
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(fakeApi.payments.claimTransfer).toHaveBeenCalledWith('p-air', {
      transactionRef: 'CI251206.1200.A00001',
      payerPhone: '+23566555407',
    });
    expect(props.onPaid).toHaveBeenCalledTimes(1);
  });

  it('SPEC-028-02 R12 — le titre de l’étape a le focus', () => {
    renderStep();
    expect(document.activeElement).toHaveTextContent('Payez votre commande');
  });

  it('SPEC-028-02-SC03 — transfert pas encore reçu : « Vérification en cours… » ; payée ensuite, la commande s’ouvre', async () => {
    const user = userEvent.setup();
    const props = renderStep();
    await screen.findByText(/avec Airtel Money/);

    fakeApi.payments.claimTransfer.mockResolvedValue({
      outcome: 'pending',
      payment: { id: 'p-air' },
    });
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(
      await screen.findByText(
        'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert.',
      ),
    ).toBeInTheDocument();
    expect(props.onPaid).not.toHaveBeenCalled();

    fakeApi.orders.get.mockResolvedValue({ ...newOrder(NOW), status: 'placed' });
    await act(async () => {
      await realtime.onChange?.();
    });
    expect(props.onPaid).toHaveBeenCalledTimes(1);
  });

  it('SPEC-028-02 R5 — montant différent : « Le montant reçu ne correspond pas au total… »', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.claimTransfer.mockResolvedValue({
      outcome: 'amount_mismatch',
      payment: { id: 'p-air' },
    });
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(
      await screen.findByText(
        'Le montant reçu ne correspond pas au total. Contactez le support DJAFAT.',
      ),
    ).toBeInTheDocument();
  });

  it('SPEC-028-02-SC04 — changer d’opérateur montre ses instructions ; revenir au premier reprend son paiement, sans nouveau', async () => {
    const user = userEvent.setup();
    const props = renderStep();
    await screen.findByText(/avec Airtel Money/);

    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    expect(await screen.findByText(/avec Tigo Cash/)).toBeInTheDocument();
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith(
      'pay-o-1-tigo_cash',
      expect.any(Object),
    );

    await user.click(screen.getByRole('radio', { name: 'Airtel Money' }));
    expect(await screen.findByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(fakeApi.payments.create).toHaveBeenCalledTimes(2);
    // R10: the operator remembered is the one checked last, even when its payment already existed.
    expect(props.onRemember).toHaveBeenLastCalledWith({
      payment: 'mobile_money',
      operator: 'airtel_money',
      operators: ['Airtel Money', 'Tigo Cash'],
    });
  });

  it('SPEC-028-02-SC07 — le temps qui reste arrive à 0 : délai passé', () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const props = renderStep();
    vi.mocked(Date.now).mockReturnValue(NOW + 899_000);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('timer')).toHaveTextContent('Il reste 0:01 pour payer');
    expect(props.onExpired).not.toHaveBeenCalled();

    vi.mocked(Date.now).mockReturnValue(NOW + 900_000);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(props.onExpired).toHaveBeenCalled();
  });

  it('SPEC-028-02-SC08 — « Choisir un autre moyen de paiement », l’avertissement, puis les espèces : payée en espèces, la commande s’ouvre', async () => {
    const user = userEvent.setup();
    const props = renderStep();
    await screen.findByText(/avec Airtel Money/);
    // SPEC-028-02 v2 R8 (SPEC-045-02 R2, R3): the warning first, the waiting payment cancelled.
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_AIRTEL, METHOD_TIGO]);
    fakeApi.payments.cancel.mockResolvedValue(cancelAnswer('p-air'));

    await user.click(screen.getByRole('button', { name: 'Choisir un autre moyen de paiement' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Payer autrement' }),
    );
    await user.click(await screen.findByRole('button', { name: 'Espèces à la livraison' }));
    await waitFor(() => expect(props.onPaid).toHaveBeenCalledTimes(1));
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-cash', {
      orderId: 'o-1',
      providerCode: 'cash',
      methodCode: 'cash_on_delivery',
    });
  });

  it('SPEC-028-02 R7 — aucun moyen : « Aucun moyen de paiement n’est disponible pour cette commande. »', () => {
    renderStep({ kind: 'no-method' });
    expect(
      screen.getByText('Aucun moyen de paiement n’est disponible pour cette commande.'),
    ).toBeInTheDocument();
    expect(fakeApi.payments.create).not.toHaveBeenCalled();
  });
});

// FEAT-045 (SPEC-045-02, F-06): « Payer autrement » — the warning, the waiting payments cancelled, the
// methods allowed now. Every expected word comes from the spec.
describe('SPEC-045-02 — payer autrement depuis l’étape du panier', () => {
  const TITLE = 'Payer autrement\u00a0?';
  const LINK = 'Choisir un autre moyen de paiement';

  async function openWarning(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole('button', { name: LINK }));
    return screen.findByRole('dialog', { name: TITLE });
  }

  beforeEach(() => {
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH, METHOD_AIRTEL, METHOD_TIGO]);
    fakeApi.payments.create.mockImplementation((key: string) =>
      Promise.resolve(
        key.includes('tigo_cash')
          ? walletPayment('p-tigo', 'Tigo Cash')
          : key.includes('airtel_money')
            ? // One payment per key: `p-air` first, then `p-air-<n>` after the n-th change.
              walletPayment(
                /-\d+$/.test(key) ? `p-air-${key.split('-').pop()}` : 'p-air',
                'Airtel Money',
              )
            : { status: 'created', payment: { id: 'p-cash', status: 'pending' } },
      ),
    );
    fakeApi.payments.cancel.mockImplementation((_key: string, id: string) =>
      Promise.resolve(cancelAnswer(id)),
    );
  });

  it('SPEC-045-02-SC01 — l’avertissement d’abord ; « Garder » ne change rien', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    expect(
      within(dialog).getByText(
        'Si vous avez déjà envoyé l’argent, ne changez pas : indiquez plutôt le numéro de transaction.',
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(fakeApi.payments.methodsForOrder).not.toHaveBeenCalled();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
  });

  it('SPEC-045-02-SC02 — confirmé : les moyens relus, puis chaque paiement annulé avec sa clé, puis les espèces ouvrent la commande', async () => {
    const user = userEvent.setup();
    const props = renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);

    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' }),
    ).toBeInTheDocument();

    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledWith('o-1');
    const cancels = fakeApi.payments.cancel.mock.calls as Array<[string, string]>;
    expect(cancels.map(([, id]) => id)).toEqual(['p-air', 'p-tigo']);
    const [firstKey, secondKey] = cancels.map(([key]) => key);
    expect(firstKey).toMatch(/^cancel-p-air-/);
    expect(secondKey).toMatch(/^cancel-p-tigo-/);
    expect(firstKey?.slice('cancel-p-air-'.length)).toBe(secondKey?.slice('cancel-p-tigo-'.length));
    // The methods were read before anything was cancelled (FEAT-045-Q13).
    expect(fakeApi.payments.methodsForOrder.mock.invocationCallOrder[0]).toBeLessThan(
      fakeApi.payments.cancel.mock.invocationCallOrder[0] ?? 0,
    );
    expect(screen.getByRole('button', { name: 'Airtel Money' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tigo Cash' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Espèces à la livraison' }));
    await waitFor(() => expect(props.onPaid).toHaveBeenCalledTimes(1));
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-cash', {
      orderId: 'o-1',
      providerCode: 'cash',
      methodCode: 'cash_on_delivery',
    });
  });

  it('SPEC-045-02-SC03 — après un changement, le même opérateur : une clé neuve, ses instructions', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await user.click(await screen.findByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
  });

  it('SPEC-045-02 R5, R7 — stockage refusé : deux changements, deux clés neuves', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    for (const round of [1, 2]) {
      const dialog = await openWarning(user);
      await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
      await user.click(await screen.findByRole('button', { name: 'Airtel Money' }));
      await waitFor(() =>
        expect(fakeApi.payments.create).toHaveBeenLastCalledWith(`pay-o-1-airtel_money-${round}`, {
          orderId: 'o-1',
          providerCode: 'airtel_money',
          methodCode: 'mobile_money',
        }),
      );
      await screen.findByText(/avec Airtel Money/);
    }
  });

  it('SPEC-045-02-SC04 — les espèces refusées entre-temps ne sont pas proposées', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_AIRTEL, METHOD_TIGO]);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    expect(screen.queryByRole('button', { name: 'Espèces à la livraison' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Airtel Money' })).toBeInTheDocument();
  });

  it('SPEC-045-02-SC05 — après « J’ai payé » en attente, ou un montant différent, le lien disparaît', async () => {
    for (const outcome of ['pending', 'amount_mismatch'] as const) {
      const user = userEvent.setup();
      const { unmount } = render(
        <MobileMoneyStep
          order={newOrder(NOW) as unknown as Order}
          step={{ kind: 'mobile-money', wallets, cashRefused: false, cash: METHOD_CASH }}
          skewMs={0}
          memory={{ payment: 'mobile_money' }}
          onRemember={vi.fn()}
          onPaid={vi.fn()}
          onExpired={vi.fn()}
        />,
      );
      await screen.findByText(/avec Airtel Money/);
      expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
      fakeApi.payments.claimTransfer.mockResolvedValue({ outcome, payment: {} });
      await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
      await waitFor(() => expect(screen.queryByRole('button', { name: LINK })).toBeNull());
      const stored = JSON.parse(window.localStorage.getItem(PAYMENTS_KEY) ?? '{}') as Record<
        string,
        { payments: Array<{ id: string; claimed?: boolean }> }
      >;
      expect(stored['o-1']?.payments.find((p) => p.id === 'p-air')?.claimed).toBe(true);
      unmount();
      window.localStorage.clear();
    }
  });

  it('SPEC-045-02-SC10 — payé entre-temps : rien d’autre n’est annulé ni créé, la commande s’ouvre', async () => {
    for (const paid of [
      () => Promise.resolve(cancelAnswer('p-air', 'succeeded')),
      () =>
        Promise.reject(
          new ApiClientError({ status: 409, code: 'PAYMENT_ALREADY_COMPLETED', message: 'done' }),
        ),
    ]) {
      const user = userEvent.setup();
      const props = {
        order: newOrder(NOW) as unknown as Order,
        step: { kind: 'mobile-money', wallets, cashRefused: false, cash: METHOD_CASH } as const,
        skewMs: 0,
        memory: { payment: 'mobile_money' as const },
        onRemember: vi.fn(),
        onPaid: vi.fn(),
        onExpired: vi.fn(),
      };
      const { unmount } = render(<MobileMoneyStep {...props} />);
      await screen.findByText(/avec Airtel Money/);
      await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
      await screen.findByText(/avec Tigo Cash/);
      fakeApi.payments.cancel.mockReset();
      fakeApi.payments.cancel.mockImplementationOnce(paid);
      const created = fakeApi.payments.create.mock.calls.length;
      const dialog = await openWarning(user);
      await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
      await waitFor(() => expect(props.onPaid).toHaveBeenCalledTimes(1));
      expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
      expect(fakeApi.payments.create).toHaveBeenCalledTimes(created);
      unmount();
      window.localStorage.removeItem(PAYMENTS_KEY);
    }
  });

  it('SPEC-045-02-SC11 — le délai passé pendant le changement : « Le délai de paiement est passé »', async () => {
    const user = userEvent.setup();
    const props = renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockResolvedValue(cancelAnswer('p-air', 'expired'));
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await waitFor(() => expect(props.onExpired).toHaveBeenCalled());
    expect(fakeApi.payments.create).toHaveBeenCalledTimes(1); // the first Airtel Money payment only
  });

  it('SPEC-045-02-SC12 — pas de réseau : la phrase française dans la fenêtre, puis la même clé', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE }),
    );
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Connexion au serveur impossible : vérifiez votre connexion, puis réessayez.',
    );
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    const keys = (fakeApi.payments.cancel.mock.calls as Array<[string, string]>).map(([k]) => k);
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it('SPEC-045-02-SC13 — double toucher : une seule relecture, une annulation par paiement', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    let release: () => void = () => {};
    fakeApi.payments.cancel.mockImplementation(
      (_key: string, id: string) =>
        new Promise((resolve) => {
          release = () => resolve(cancelAnswer(id));
        }),
    );
    const dialog = await openWarning(user);
    const confirm = within(dialog).getByRole('button', { name: 'Payer autrement' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1));
    act(() => release());
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    expect(fakeApi.payments.methodsForOrder).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
  });

  it('SPEC-045-02-SC14 — jamais le texte du serveur : une erreur 500, puis `COD_LIMIT`', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockRejectedValueOnce(
      new ApiClientError({ status: 500, code: 'INTERNAL', message: 'Internal server error' }),
    );
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Le changement de moyen de paiement n’a pas abouti. Réessayez dans un instant.',
    );
    expect(screen.queryByText(/Internal server error/)).toBeNull();

    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    fakeApi.payments.create.mockRejectedValueOnce(
      new ApiClientError({ status: 409, code: 'COD_LIMIT', message: 'Cash on delivery limit' }),
    );
    await user.click(screen.getByRole('button', { name: 'Espèces à la livraison' }));
    expect(
      await screen.findByText('Le paiement à la livraison n’est pas possible pour cette commande.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Cash on delivery/)).toBeNull();
  });

  // Review FEAT-045 #3: the payment shown last is the one found again after a reload (R8).
  it('SPEC-045-02 R7 — Airtel, Tigo, puis Airtel de nouveau : Airtel est gardé en dernier, sans nouveau paiement', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air', 'p-tigo']);
    await user.click(screen.getByRole('radio', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-tigo', 'p-air']);
    expect(fakeApi.payments.create).toHaveBeenCalledTimes(2);
  });

  // Review FEAT-045 #6: a payment still being created would not be cancelled.
  it('SPEC-045-02 R3 — pendant que le paiement se crée (« Un instant… ») : pas de lien', async () => {
    let release: () => void = () => {};
    fakeApi.payments.create.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          release = () => resolve(walletPayment('p-air', 'Airtel Money'));
        }),
    );
    renderStep();
    expect(await screen.findByText('Un instant…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    act(() => release());
    await screen.findByText(/avec Airtel Money/);
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
  });

  it('SPEC-045-02 UI — le changement fait : le focus sur « Comment voulez-vous payer ? »', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    const title = await screen.findByRole('heading', {
      level: 2,
      name: 'Comment voulez-vous payer ?',
    });
    await waitFor(() => expect(title).toHaveFocus());
  });

  // Review FEAT-045 #2: declared paid before (the order's page, a reload): the step offers no change.
  it('SPEC-045-02 R1 — un paiement de la commande déjà déclaré payé dans ce navigateur : pas de lien', async () => {
    rememberWalletPayment(METHOD_AIRTEL as unknown as PaymentMethodOption, {
      id: 'p-old',
      providerCode: 'airtel_money',
      key: 'k-old',
      request: { orderId: 'o-1', providerCode: 'airtel_money', methodCode: 'mobile_money' },
    });
    markClaimed('o-1', 'p-old');
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  // Review FEAT-045 #7. v3 (review FEAT-045 2.3): the failure stops before the payment shown
  // (Tigo Cash), so « Garder » keeps it and its link; the payment without a clear answer (Airtel
  // Money) is cancelled again by the next confirmation.
  it('SPEC-045-02 R5 — « Garder » après un échec : la confirmation suivante a des clés neuves', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    fakeApi.payments.cancel.mockRejectedValueOnce(
      new ApiClientError({ status: 0, code: 'NETWORK', message: NETWORK_MESSAGE }),
    );
    let dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await within(dialog).findByRole('alert');
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    const keys = (fakeApi.payments.cancel.mock.calls as Array<[string, string]>)
      .filter(([, id]) => id === 'p-air')
      .map(([k]) => k);
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
  });

  // Review FEAT-045 #16: cash refused at first, allowed in the methods read again.
  it('SPEC-045-02 R3 — les espèces permises après le changement : l’avertissement « pas possible » s’en va', async () => {
    const user = userEvent.setup();
    renderStep({ kind: 'mobile-money', wallets, cashRefused: true, cash: null });
    expect(
      screen.getByText('Le paiement à la livraison n’est pas possible pour cette commande.'),
    ).toBeInTheDocument();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(
      await screen.findByRole('button', { name: 'Espèces à la livraison' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Le paiement à la livraison n’est pas possible pour cette commande.'),
    ).toBeNull();
  });

  // FEAT-045 second review (SPEC-045-02 v3).
  const VERIFYING =
    'Vérification en cours : votre commande partira au restaurant dès que DJAFAT aura reçu le transfert.';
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

  // Review FEAT-045 2.4: the link waits for every payment being created, not the first to answer.
  it('SPEC-045-02 R1 — deux paiements qui se créent : pas de lien tant que le second n’a pas répondu', async () => {
    const answers: Array<() => void> = [];
    fakeApi.payments.create.mockImplementation(
      (key: string) =>
        new Promise((resolve) => {
          answers.push(() =>
            resolve(
              key.includes('tigo_cash')
                ? walletPayment('p-tigo', 'Tigo Cash')
                : walletPayment('p-air', 'Airtel Money'),
            ),
          );
        }),
    );
    const user = userEvent.setup();
    renderStep();
    expect(await screen.findByText('Un instant…')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await waitFor(() => expect(fakeApi.payments.create).toHaveBeenCalledTimes(2));

    // Airtel Money answers first; Tigo Cash is still being created.
    await act(async () => {
      answers[0]?.();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air']);
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(screen.getByText('Un instant…')).toBeInTheDocument();

    act(() => answers[1]?.());
    expect(await screen.findByText(/avec Tigo Cash/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
  });

  // Review FEAT-045 M1: the answer may say that the money was sent — no change while it is awaited.
  it('SPEC-045-02-SC17 — « J’ai payé » qui attend sa réponse : pas de lien ; répondu « en attente », aucune annulation', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    await answer('pending');
    expect(await screen.findByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(fakeApi.payments.methodsForOrder).not.toHaveBeenCalled();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  // FEAT-045-Q35: « J'ai payé » never leaves while the window is open, and the window never opens
  // while it waits (above) — a change and a claim never overlap.
  it('SPEC-045-02-SC17 — la fenêtre ouverte : « J’ai payé » derrière elle ne part pas ; « Payer autrement » fait le changement', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    const claimButton = screen.getByRole('button', { name: 'J’ai payé' });
    expect(claimButton).toBeDisabled();
    fireEvent.click(claimButton); // a tap that reaches it behind the window
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      await screen.findByRole('heading', { name: 'Comment voulez-vous payer ?' }),
    ).toBeInTheDocument();
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
  });

  // Review FEAT-045 M2: « J'ai payé » answered in another tab of this browser counts too.
  it('SPEC-045-02-SC17 — « J’ai payé » répondu dans un autre onglet : le lien touché n’ouvre rien, « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    markClaimed('o-1', 'p-air'); // the other tab's « J’ai payé », answered « en attente »
    await user.click(screen.getByRole('button', { name: LINK }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(fakeApi.payments.methodsForOrder).not.toHaveBeenCalled();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    await focusOnVerifying(); // UI v3: the link touched has gone
  });

  it('SPEC-045-02-SC17 — « J’ai payé » répondu dans un autre onglet pendant l’avertissement : « Payer autrement » ferme la fenêtre, rien n’est envoyé', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    markClaimed('o-1', 'p-air');
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(fakeApi.payments.methodsForOrder).not.toHaveBeenCalled();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    await focusOnVerifying(); // UI v3: the window's link has gone
  });

  it('SPEC-045-02-SC17 — « J’ai payé » répondu dans un autre onglet : le lien disparaît aussi de celui-ci', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(
      <MobileMoneyStep
        order={newOrder(NOW) as unknown as Order}
        step={{ kind: 'mobile-money', wallets, cashRefused: false, cash: METHOD_CASH }}
        skewMs={0}
        memory={{ payment: 'mobile_money' }}
        onRemember={vi.fn()}
        onPaid={vi.fn()}
        onExpired={vi.fn()}
      />,
    );
    await screen.findByText(/avec Airtel Money/);
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();

    // Gone with the step: every `storage` listener it added is removed.
    unmount();
    const listeners = (spy: typeof added) =>
      spy.mock.calls.filter(([type]) => type === 'storage').map(([, listener]) => listener);
    expect(listeners(added)).not.toHaveLength(0);
    for (const listener of listeners(added)) expect(listeners(removed)).toContain(listener);
  });

  // Review FEAT-045 M3: the payment shown, forgotten by another tab, is no longer shown as waiting.
  it('SPEC-045-02-SC18 — le paiement montré, annulé par un autre onglet : « Comment voulez-vous payer ? », la phrase, puis une clé neuve', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    // The other tab's « Payer autrement »: Airtel Money cancelled and forgotten, then the change
    // counted — two writes, two `storage` events.
    otherTab(() => forgetPayments('o-1', ['p-air']));
    otherTab(() => countChange('o-1'));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' }),
    ).toBeInTheDocument();
    expect(screen.getByText(GONE)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Espèces à la livraison' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tigo Cash' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(screen.queryByText(GONE)).toBeNull();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  it('SPEC-045-02-SC18 — un paiement que la mémoire n’a pas pu garder (stockage plein) reste affiché', async () => {
    const full = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    full.mockRestore();
    // Another tab writes the order's memory, which never held this payment.
    otherTab(() => countChange('o-1'));
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    expect(screen.queryByText(GONE)).toBeNull();
  });

  it('SPEC-045-02-SC18 — la mémoire oubliée en entier dans un autre onglet (« Déconnexion ») : le paiement reste affiché', async () => {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    otherTab(() => forgetAllPayments());
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(screen.queryByText(GONE)).toBeNull();
  });

  // Review FEAT-045 2.3: after a stop midway, « Garder » never shows again a payment perhaps cancelled.
  it('SPEC-045-02-SC16 — arrêté en route, puis « Garder » : « Comment voulez-vous payer ? » et la phrase ; Airtel Money de nouveau, un nouveau paiement', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    // Airtel Money cancelled; no answer for Tigo Cash: perhaps cancelled, perhaps not.
    fakeApi.payments.cancel.mockImplementation((_key: string, id: string) =>
      id === 'p-tigo' ? Promise.reject(network()) : Promise.resolve(cancelAnswer(id)),
    );
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    const title = await screen.findByRole('heading', {
      level: 2,
      name: 'Comment voulez-vous payer ?',
    });
    expect(screen.getByText(STOPPED)).toBeInTheDocument();
    expect(screen.queryByText(/avec Tigo Cash/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'J’ai payé' })).toBeNull();
    await waitFor(() => expect(title).toHaveFocus());
    // Cancelled: forgotten; without a clear answer: kept, for a later change to cancel.
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-tigo']);
    expect(orderPayments('o-1').changes).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(screen.queryByText(STOPPED)).toBeNull();
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-tigo', 'p-air-1']);
  });

  // Fourth verification (FEAT-045-Q35): the payment shown, perhaps cancelled, is never shown again.
  it('SPEC-045-02-SC16 — arrêté en route sur le paiement montré (sans réponse claire), puis « Garder » : son opérateur choisi de nouveau crée un nouveau paiement, avec une clé neuve', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    await user.click(screen.getByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenCalledTimes(2);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air', 'p-air-1']);
  });

  it('SPEC-045-02-SC16 — stockage refusé : le paiement sans réponse claire est annulé au changement suivant, avec une clé neuve', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    fakeApi.payments.cancel
      .mockImplementationOnce((_key: string, id: string) => Promise.resolve(cancelAnswer(id)))
      .mockImplementationOnce(() => Promise.reject(network()));
    let dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await within(dialog).findByRole('alert');
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await user.click(await screen.findByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);

    dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await screen.findByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    const calls = fakeApi.payments.cancel.mock.calls as Array<[string, string]>;
    expect(calls.map(([, id]) => id)).toEqual(['p-air', 'p-tigo', 'p-tigo', 'p-air-1']);
    expect(calls[2]?.[0]).not.toBe(calls[1]?.[0]);
  });

  it('SPEC-045-02-SC16 — les moyens illisibles, rien n’est parti, puis « Garder » : le paiement reste affiché', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.methodsForOrder.mockRejectedValueOnce(network());
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await within(dialog).findByRole('alert');
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    expect(screen.queryByText(STOPPED)).toBeNull();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
    expect(orderPayments('o-1').changes).toBe(0);
  });

  // v3: cancelled meanwhile (another tab), the payment answers 409 to « J’ai payé ».
  it('SPEC-045-02 R10 — « J’ai payé » refusé, le paiement n’attend plus : la phrase française, jamais celle du serveur', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.claimTransfer.mockRejectedValue(
      new ApiClientError({
        status: 409,
        code: 'PAYMENT_INVALID_STATE',
        message: 'Only a pending mobile money payment can be matched to a transfer.',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(
      await screen.findByText(
        'Ce paiement n’attend plus de transfert. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Only a pending/)).toBeNull();
  });

  // Verification of the second review's corrections (FEAT-045): the money sent wins over a stopped
  // change (R1 v3); a payment forgotten elsewhere never gives its key again (R5 v3).
  /** Airtel Money's cancel without an answer, then « J’ai payé » answered « en attente » elsewhere. */
  async function stoppedThenClaimedElsewhere(user: ReturnType<typeof userEvent.setup>) {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    otherTab(() => markClaimed('o-1', 'p-air'));
    return dialog;
  }

  /** The step keeps the payment declared paid: its card, « Vérification en cours… », no choice. */
  async function keepsTheDeclaredPayment() {
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Comment voulez-vous payer ?' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Espèces à la livraison' })).toBeNull();
    expect(screen.queryByText(STOPPED)).toBeNull();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    await focusOnVerifying();
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
    // What the stopped attempt sent is still settled: a change counted, the declared payment kept.
    expect(orderPayments('o-1').payments.map((p) => [p.id, p.claimed])).toEqual([['p-air', true]]);
    expect(orderPayments('o-1').changes).toBe(1);
  }

  it('SPEC-045-02-SC17 — arrêté en route, puis « J’ai payé » répondu dans un autre onglet : « Garder » garde le paiement et « Vérification en cours… », sans les choix', async () => {
    const user = userEvent.setup();
    const dialog = await stoppedThenClaimedElsewhere(user);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await keepsTheDeclaredPayment();
  });

  it('SPEC-045-02-SC17 — arrêté en route, puis « J’ai payé » répondu dans un autre onglet : « Payer autrement » ferme la fenêtre, le paiement et « Vérification en cours… » restent', async () => {
    const user = userEvent.setup();
    const dialog = await stoppedThenClaimedElsewhere(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await keepsTheDeclaredPayment();
  });

  it('SPEC-045-02 UI — le focus sur le lien quand « J’ai payé » est répondu dans un autre onglet : il va à « Vérification en cours… »', async () => {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    screen.getByRole('button', { name: LINK }).focus();
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
    await focusOnVerifying();
  });

  it('SPEC-045-02-SC18 — oublié par un autre onglet sans changement compté (trouvé fini à son rechargement) : Airtel Money de nouveau, une clé neuve', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
  });

  it('SPEC-045-02-SC18 — la fenêtre ouverte sur le paiement qu’un autre onglet annule : elle se ferme, les choix et la phrase, le focus sur le titre', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await openWarning(user);
    otherTab(() => forgetPayments('o-1', ['p-air']));
    otherTab(() => countChange('o-1'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const title = screen.getByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' });
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await waitFor(() => expect(title).toHaveFocus());
    expect(fakeApi.payments.methodsForOrder).not.toHaveBeenCalled();
    expect(fakeApi.payments.cancel).not.toHaveBeenCalled();
  });

  it('SPEC-045-02-SC18 — le focus dans le paiement qu’un autre onglet annule : il va au titre « Comment voulez-vous payer ? »', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByLabelText('Numéro de transaction (dans le SMS de l’opérateur)'));
    otherTab(() => forgetPayments('o-1', ['p-air']));
    otherTab(() => countChange('o-1'));
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' }),
      ).toHaveFocus(),
    );
  });

  // Verification of these corrections (FEAT-045-Q34): the payments the server cancelled leave the
  // step even once « J'ai payé » was answered; « J'ai payé » waiting when the window closes; its
  // answer kept for the other tabs; the choices after a declaration; the count; the focus.
  const MISMATCH = 'Le montant reçu ne correspond pas au total. Contactez le support DJAFAT.';
  const REFUSED =
    'Ce paiement n’attend plus de transfert. Si vous avez déjà envoyé l’argent, contactez le support DJAFAT.';

  it('SPEC-045-02-SC16 — arrêté en route (Airtel Money annulé, Tigo Cash montré sans réponse), Tigo Cash déclaré payé dans un autre onglet, puis « Garder » : Airtel Money coché de nouveau, un nouveau paiement avec une clé neuve', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    fakeApi.payments.cancel.mockImplementation((_key: string, id: string) =>
      id === 'p-tigo' ? Promise.reject(network()) : Promise.resolve(cancelAnswer(id)),
    );
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    otherTab(() => markClaimed('o-1', 'p-tigo'));
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(/avec Tigo Cash/)).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(orderPayments('o-1').payments.map((p) => [p.id, p.claimed])).toEqual([['p-tigo', true]]);

    // Airtel Money, answered cancelled by the server, is never shown again: a new payment, a new key.
    await user.click(screen.getByRole('radio', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-tigo', 'p-air-1']);
  });

  // FEAT-045-Q35 (rewritten: « J'ai payé » no longer leaves behind the window, so the stopped
  // attempt is settled as SC16 says, and a claim answered later finds the window closed).
  it('SPEC-045-02-SC16 — arrêté en route : « J’ai payé » derrière la fenêtre ne part pas ; « Garder », les choix et la phrase de l’arrêt, rien de déclaré', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    const claimButton = screen.getByRole('button', { name: 'J’ai payé' });
    expect(claimButton).toBeDisabled();
    fireEvent.click(claimButton);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const title = await screen.findByRole('heading', {
      level: 2,
      name: 'Comment voulez-vous payer ?',
    });
    expect(screen.getByText(STOPPED)).toBeInTheDocument();
    expect(screen.queryByText(/avec Airtel Money/)).toBeNull();
    await waitFor(() => expect(title).toHaveFocus());
    expect(fakeApi.payments.claimTransfer).not.toHaveBeenCalled();
    // Nothing declared: the payment without a clear answer stays, for a later change to cancel.
    expect(orderPayments('o-1').payments.map((p) => [p.id, p.claimed])).toEqual([
      ['p-air', undefined],
    ]);
    expect(orderPayments('o-1').changes).toBe(1);
  });

  it('SPEC-045-02 R10 — la fenêtre fermée, le focus revient au lien et « J’ai payé » repart ; refusé, la phrase du refus sur le paiement, qui reste avec son lien', async () => {
    const user = userEvent.setup();
    let refuse: (err: unknown) => void = () => {};
    fakeApi.payments.claimTransfer.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          refuse = reject;
        }),
    );
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(screen.getByRole('button', { name: LINK })).toHaveFocus());
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(fakeApi.payments.claimTransfer).toHaveBeenCalledTimes(1);
    await act(async () => {
      refuse(
        new ApiClientError({
          status: 409,
          code: 'PAYMENT_INVALID_STATE',
          message: 'Only a pending mobile money payment can be matched to a transfer.',
        }),
      );
      await Promise.resolve();
    });
    expect(await screen.findByText(REFUSED)).toBeInTheDocument();
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: LINK })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Comment voulez-vous payer ?' })).toBeNull();
  });

  it('SPEC-045-02 R1 — « J’ai payé » répondu dans un autre onglet pendant que l’étape propose les choix : « Vérification en cours… », sans les espèces', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    await screen.findByRole('heading', { name: 'Comment voulez-vous payer ?' });
    expect(screen.getByRole('button', { name: 'Espèces à la livraison' })).toBeInTheDocument();
    // There, Tigo Cash started on the order's page, then declared paid.
    otherTab(() => {
      rememberWalletPayment(METHOD_TIGO, {
        id: 'p-tigo',
        providerCode: 'tigo_cash',
        key: 'k-tigo',
        request: { orderId: 'o-1', providerCode: 'tigo_cash', methodCode: 'mobile_money' },
      });
      markClaimed('o-1', 'p-tigo');
    });
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Espèces à la livraison' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Tigo Cash' })).toBeInTheDocument();
  });

  it('SPEC-028-02 R5, SPEC-045-02 R1 — « montant différent » répondu dans un autre onglet : la phrase du support, pas « Vérification en cours… »', async () => {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    otherTab(() => markClaimed('o-1', 'p-air', Date.now(), 'amount_mismatch'));
    expect(screen.getByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
    expect(screen.queryByRole('button', { name: LINK })).toBeNull();
  });

  it('SPEC-045-02 R1 — « J’ai payé » sans réponse ici, puis répondu dans un autre onglet : « Vérification en cours… », l’erreur d’avant s’en va', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.claimTransfer.mockRejectedValueOnce(network());
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    expect(await screen.findByText(NETWORK_MESSAGE)).toBeInTheDocument();
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByText(NETWORK_MESSAGE)).toBeNull();
  });

  it('SPEC-045-02-SC18 — après « J’ai payé » répondu dans un autre onglet, le paiement oublié ailleurs reste : « Vérification en cours… », sans les choix', async () => {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    otherTab(() => markClaimed('o-1', 'p-air'));
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(/avec Airtel Money/)).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByText(GONE)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Comment voulez-vous payer ?' })).toBeNull();
  });

  it('SPEC-045-02 R5 — arrêté en route sur le paiement montré, puis oublié par un autre onglet sans changement compté : un seul changement, la clé qui suit', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.cancel.mockRejectedValueOnce(network());
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    otherTab(() => forgetPayments('o-1', ['p-air']));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    expect(orderPayments('o-1').changes).toBe(1);
  });

  it('SPEC-045-02 UI — le paiement oublié par un autre onglet : un focus hors du paiement, ailleurs dans la page ou nulle part, ne bouge pas', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const stepTitle = screen.getByText('Payez votre commande');
    expect(stepTitle).toHaveFocus(); // R12
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(stepTitle).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    (document.activeElement as HTMLElement | null)?.blur();
    otherTab(() => forgetPayments('o-1', ['p-air-1']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(document.activeElement).toBe(document.body);
  });

  // Fourth verification of these corrections (FEAT-045-Q35): the latest answer, in every tab.
  it('SPEC-028-02 R5, SPEC-045-02 R1 — une réponse plus récente dans un autre onglet se dit ici aussi ; la mémoire oubliée là-bas n’y change rien', async () => {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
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

  it('SPEC-028-02 R5, SPEC-045-02 R1, R7 — « montant différent » répondu ici : gardé en mémoire ; « en attente » répondu ensuite ailleurs, « Vérification en cours… »', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    await answer('amount_mismatch');
    expect(await screen.findByText(MISMATCH)).toBeInTheDocument();
    expect(orderClaim('o-1')).toBe('amount_mismatch'); // what the other tabs and a reload read
    otherTab(() => markClaimed('o-1', 'p-air'));
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByText(MISMATCH)).toBeNull();
  });

  it('SPEC-028-02 R5, SPEC-045-02 R1 — « J’ai payé » répondu ici, un autre opérateur, puis le premier de nouveau : sa réponse revient avec son paiement', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    await answer('amount_mismatch');
    expect(await screen.findByText(MISMATCH)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    expect(screen.queryByText(MISMATCH)).toBeNull(); // not this payment's answer
    await user.click(screen.getByRole('radio', { name: 'Airtel Money' }));
    expect(await screen.findByText(MISMATCH)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
  });

  it('SPEC-045-02 R1, UI — les choix sans autre moyen que les espèces, le focus dessus, déclaré payé dans un autre onglet : rien à choisir, « Vérification en cours… », le focus au titre', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    fakeApi.payments.methodsForOrder.mockResolvedValue([METHOD_CASH]);
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    const title = await screen.findByRole('heading', {
      level: 2,
      name: 'Comment voulez-vous payer ?',
    });
    await waitFor(() => expect(title).toHaveFocus());
    const cash = screen.getByRole('button', { name: 'Espèces à la livraison' });
    cash.focus();
    expect(cash).toHaveFocus();
    otherTab(() => {
      rememberWalletPayment(METHOD_TIGO, {
        id: 'p-tigo',
        providerCode: 'tigo_cash',
        key: 'k-tigo',
        request: { orderId: 'o-1', providerCode: 'tigo_cash', methodCode: 'mobile_money' },
      });
      markClaimed('o-1', 'p-tigo');
    });
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Espèces à la livraison' })).toBeNull();
    expect(
      screen.queryByText('Aucun moyen de paiement n’est disponible pour cette commande.'),
    ).toBeNull();
    await waitFor(() => expect(title).toHaveFocus());
  });

  it('SPEC-045-02-SC18 — le focus sur le lien quand un autre onglet annule le paiement : il va au titre « Comment voulez-vous payer ? »', async () => {
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    screen.getByRole('button', { name: LINK }).focus();
    otherTab(() => forgetPayments('o-1', ['p-air']));
    expect(screen.getByText(GONE)).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Comment voulez-vous payer ?' }),
      ).toHaveFocus(),
    );
  });

  it('SPEC-045-02-SC16 — arrêté en route sur Airtel Money (sans réponse), Tigo Cash montré puis déclaré payé dans un autre onglet, « Garder » : Airtel Money coché de nouveau, une clé neuve', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    fakeApi.payments.cancel.mockRejectedValueOnce(network()); // Airtel Money, the first sent
    const dialog = await openWarning(user);
    await user.click(within(dialog).getByRole('button', { name: 'Payer autrement' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
    expect(fakeApi.payments.cancel).toHaveBeenCalledTimes(1);
    otherTab(() => markClaimed('o-1', 'p-tigo'));
    await user.click(within(dialog).getByRole('button', { name: 'Garder' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByText(/avec Tigo Cash/)).toBeInTheDocument();
    expect(screen.getByText(VERIFYING)).toBeInTheDocument();
    // Airtel Money, perhaps cancelled, is never shown again: a new payment, a new key.
    await user.click(screen.getByRole('radio', { name: 'Airtel Money' }));
    await screen.findByText(/avec Airtel Money/);
    expect(fakeApi.payments.create).toHaveBeenLastCalledWith('pay-o-1-airtel_money-1', {
      orderId: 'o-1',
      providerCode: 'airtel_money',
      methodCode: 'mobile_money',
    });
    // Without a clear answer, it stays remembered (R10).
    expect(orderPayments('o-1').payments.map((p) => p.id)).toEqual(['p-air', 'p-tigo', 'p-air-1']);
  });

  it('SPEC-045-02 R1 — « J’ai payé » répondu ici, puis un autre opérateur : un signal d’un autre onglet sans réponse nouvelle ne lui donne pas la phrase', async () => {
    const user = userEvent.setup();
    renderStep();
    await screen.findByText(/avec Airtel Money/);
    const answer = claimAnsweredLater();
    await user.click(screen.getByRole('button', { name: 'J’ai payé' }));
    await answer('pending');
    expect(await screen.findByText(VERIFYING)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Tigo Cash' }));
    await screen.findByText(/avec Tigo Cash/);
    expect(screen.queryByText(VERIFYING)).toBeNull(); // not this payment's answer
    // Another order of this browser, written there: this order's answer has not changed.
    otherTab(() =>
      rememberWalletPayment(METHOD_TIGO, {
        id: 'p-other',
        providerCode: 'tigo_cash',
        key: 'k-other',
        request: { orderId: 'o-2', providerCode: 'tigo_cash', methodCode: 'mobile_money' },
      }),
    );
    expect(screen.getByText(/avec Tigo Cash/)).toBeInTheDocument();
    expect(screen.queryByText(VERIFYING)).toBeNull();
  });
});
