// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  METHOD_AIRTEL,
  METHOD_CASH,
  METHOD_TIGO,
  fakeApi,
  resetBrowser,
  resetFakeApi,
  signIn,
} from '@/test/fake-api';
import { PaymentPicker } from './PaymentPicker';

vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  signIn();
});
afterEach(() => {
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
