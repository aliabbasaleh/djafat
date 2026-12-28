// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductDetail } from '@djafat/sdk';
import { ToastProvider } from '@djafat/ui';
import { readGuestCart } from '@/lib/guest-cart';
import { resetBrowser, resetFakeApi } from '@/test/fake-api';
import { DishPanelContext } from './menu/DishPanelContext';
import { ProductOptionsForm } from './ProductOptionsForm';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/restaurants/chez-fatime/products/p-poulet',
  useRouter: () => nav.router,
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const money = (minor: string) => ({ minor, currency: 'XAF' });
/** « Poulet braisé » with a required group (Demi / Entier). */
const POULET: ProductDetail = {
  id: 'p-poulet',
  slug: 'poulet-braise',
  name: 'Poulet braisé',
  description: null,
  imageUrl: null,
  price: money('3000'),
  isAvailable: true,
  hasOptions: true,
  restaurantId: 'r-fatime',
  categoryId: 'grill',
  optionGroups: [
    {
      id: 'g-taille',
      name: 'Taille',
      selectionType: 'single',
      minSelections: 1,
      maxSelections: 1,
      isRequired: true,
      options: [
        { id: 'o-demi', name: 'Demi', priceDelta: money('0'), isAvailable: true },
        { id: 'o-entier', name: 'Entier', priceDelta: money('2500'), isAvailable: true },
      ],
    },
  ],
};
const FATIME = { id: 'r-fatime', slug: 'chez-fatime', name: 'Chez Fatimé' };

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  for (const fn of Object.values(nav.router)) fn.mockReset();
});
afterEach(() => {
  resetBrowser();
});

describe('SPEC-041-02 — « Ajouter au panier » reste sur place', () => {
  it('SPEC-041-02-SC07 — dans le panneau : l’option choisie, « Ajouter » ajoute, ferme le panneau, « Ajouté au panier · Annuler »', async () => {
    const user = userEvent.setup();
    const close = vi.fn();
    render(
      <ToastProvider>
        <DishPanelContext.Provider value={{ close }}>
          <ProductOptionsForm product={POULET} restaurant={FATIME} />
        </DishPanelContext.Provider>
      </ToastProvider>,
    );
    const add = screen.getByRole('button', { name: 'Ajouter au panier' });
    expect(add).toBeDisabled(); // R5: the required option is missing
    await user.click(screen.getByRole('radio', { name: /Entier/ }));
    await user.click(add);
    expect(close).toHaveBeenCalledTimes(1);
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(readGuestCart()?.items).toEqual([
      expect.objectContaining({
        productId: 'p-poulet',
        optionIds: ['o-entier'],
        optionNames: ['Entier'],
        quantity: 1,
        unitPriceMinor: '5500',
      }),
    ]);
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Ajouté au panier');
    expect(within(toast).getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
  });

  it('SPEC-041-02-SC07 — sur la page du plat ouverte directement : la page reste, plus de passage par /panier', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ProductOptionsForm product={POULET} restaurant={FATIME} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('radio', { name: /Demi/ }));
    await user.click(screen.getByRole('button', { name: 'Ajouter au panier' }));
    expect(screen.getByRole('status')).toHaveTextContent('Ajouté au panier');
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Ajouter au panier' })).toBeInTheDocument();
  });

  it('SPEC-041-01-SC07 — restaurant en pause : « Ajouter au panier » grisé, « Restaurant fermé »', () => {
    render(
      <ToastProvider>
        <ProductOptionsForm product={POULET} restaurant={FATIME} closedReason="Restaurant fermé" />
      </ToastProvider>,
    );
    const add = screen.getByRole('button', { name: 'Ajouter au panier' });
    expect(add).toBeDisabled();
    expect(add).toHaveAttribute('title', 'Restaurant fermé');
  });
});
