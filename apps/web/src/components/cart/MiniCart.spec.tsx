// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@djafat/ui';
import { CartIndicator } from '@/components/CartIndicator';
import { writeGuestCart, type GuestCart } from '@/lib/guest-cart';
import { resetBrowser, resetFakeApi } from '@/test/fake-api';
import { screenWidth } from '@/test/screen-width';

const nav = vi.hoisted(() => ({ pathname: '/restaurants/chez-fatime' }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const TWO_DISHES: GuestCart = {
  restaurant: { id: 'r-fatime', slug: 'chez-fatime', name: 'Chez Fatimé' },
  items: [
    {
      productId: 'p-poulet',
      name: 'Poulet braisé',
      optionIds: ['o-demi'],
      optionNames: ['Demi'],
      quantity: 1,
      unitPriceMinor: '3000',
    },
    {
      productId: 'p-frites',
      name: 'Frites',
      optionIds: [],
      optionNames: [],
      quantity: 1,
      unitPriceMinor: '1500',
    },
  ],
};

function renderButton() {
  render(
    <ToastProvider>
      <CartIndicator />
    </ToastProvider>,
  );
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  nav.pathname = '/restaurants/chez-fatime';
  writeGuestCart(TWO_DISHES);
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetBrowser();
});

describe('SPEC-041-03 — le mini-panier de la barre du haut', () => {
  it('SPEC-041-03-SC10 — 1366 px : un clic ouvre les 2 lignes, le sous-total et « Commander » ; Échap ferme et rend le focus', async () => {
    const user = userEvent.setup();
    screenWidth(1366);
    renderButton();
    const button = await screen.findByRole('button', { name: 'Panier, 2 plats' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    const panel = screen.getByRole('dialog', { name: 'Votre panier' });
    expect(within(panel).getByText('Poulet braisé')).toBeInTheDocument();
    expect(within(panel).getByText('Frites')).toBeInTheDocument();
    expect(panel.textContent?.replace(/\s/g, ' ')).toContain('Sous-total4 500 FCFA');
    expect(within(panel).getByRole('link', { name: 'Commander' })).toHaveAttribute(
      'href',
      '/panier',
    );
    expect(within(panel).getByRole('link', { name: 'Voir le panier' })).toHaveAttribute(
      'href',
      '/panier',
    );

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(button).toHaveFocus();
  });

  it('SPEC-041-03-SC10 — 390 px : le même bouton mène à /panier ; sur /panier aussi', async () => {
    screenWidth(390);
    const { unmount } = render(
      <ToastProvider>
        <CartIndicator />
      </ToastProvider>,
    );
    expect(await screen.findByRole('link', { name: 'Panier, 2 plats' })).toHaveAttribute(
      'href',
      '/panier',
    );
    unmount();

    screenWidth(1366);
    nav.pathname = '/panier';
    renderButton();
    expect(await screen.findByRole('link', { name: 'Panier, 2 plats' })).toHaveAttribute(
      'href',
      '/panier',
    );
  });

  it('SPEC-041-03-SC03 — « − » à 1 dans le mini-panier ouvre « Retirer ce plat ? » ; rien n’est retiré avant « Retirer », puis la ligne part et le mini-panier reste ouvert', async () => {
    const user = userEvent.setup();
    screenWidth(1366);
    renderButton();
    await user.click(await screen.findByRole('button', { name: 'Panier, 2 plats' }));
    await user.click(screen.getByRole('button', { name: 'Retirer un Frites' }));
    const dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    expect(dialog).toHaveTextContent('Frites');
    const panel = screen.getByRole('dialog', { name: 'Votre panier' });
    expect(within(panel).getByText('Frites')).toBeInTheDocument();

    // Review FEAT-041 #1: the window is outside the mini-panier (a portal); pressing in it must not close
    // the mini-panier first and drop « Retirer ».
    await user.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Retirer ce plat ?' })).toBeNull(),
    );
    const stillOpen = screen.getByRole('dialog', { name: 'Votre panier' });
    expect(within(stillOpen).queryByText('Frites')).toBeNull();
    expect(within(stillOpen).getByText('Poulet braisé')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Panier, 1 plat' })).toBeInTheDocument();
    // SPEC-041-03 UI: the « − » that opened the window is gone — the focus stays in the mini-panier.
    await waitFor(() => expect(stillOpen).toContainElement(document.activeElement as HTMLElement));
  });
});
