// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order, PaymentMethodOption } from '@djafat/sdk';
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

  it('SPEC-028-02-SC08 — « Choisir un autre moyen de paiement » puis les espèces : payée en espèces, la commande s’ouvre', async () => {
    const user = userEvent.setup();
    const props = renderStep();
    await screen.findByText(/avec Airtel Money/);

    await user.click(screen.getByRole('button', { name: 'Choisir un autre moyen de paiement' }));
    await user.click(screen.getByRole('button', { name: 'Espèces à la livraison' }));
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
