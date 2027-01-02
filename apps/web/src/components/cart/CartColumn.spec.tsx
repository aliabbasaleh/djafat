// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MenuCategoryWithProducts } from '@djafat/sdk';
import { ToastProvider } from '@djafat/ui';
import { RestaurantMenu } from '@/components/menu/RestaurantMenu';
import { writeGuestCart, type GuestCart } from '@/lib/guest-cart';
import { resetBrowser, resetFakeApi } from '@/test/fake-api';
import { screenWidth } from '@/test/screen-width';

vi.mock('next/navigation', () => ({
  usePathname: () => '/restaurants/chez-fatime',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

const money = (minor: string) => ({ minor, currency: 'XAF' });
const MENU: MenuCategoryWithProducts[] = [
  {
    id: 'accomp',
    name: 'Accompagnements',
    description: null,
    imageUrl: null,
    kind: null,
    icon: null,
    sortOrder: 0,
    products: [
      {
        id: 'p-frites',
        slug: 'frites',
        name: 'Frites',
        description: null,
        imageUrl: null,
        price: money('1000'),
        isAvailable: true,
        hasOptions: false,
      },
    ],
  },
];
const FATIME = {
  id: 'r-fatime',
  slug: 'chez-fatime',
  name: 'Chez Fatimé',
  availability: 'OPEN' as const,
  minOrder: money('5000'),
};
const SAHEL_CART: GuestCart = {
  restaurant: { id: 'r-sahel', slug: 'sahel-grill', name: 'Le Sahel Grill' },
  items: [
    {
      productId: 'p-brochettes',
      name: 'Brochettes',
      optionIds: [],
      optionNames: [],
      quantity: 2,
      unitPriceMinor: '1500',
    },
  ],
};

function renderMenu() {
  render(
    <ToastProvider>
      <RestaurantMenu restaurant={FATIME} menu={MENU} />
    </ToastProvider>,
  );
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetBrowser();
});

describe('SPEC-041-03 — la colonne du panier, à partir de 1240 px', () => {
  it('SPEC-041-03-SC11 — 1366 px : « Votre panier » montre la ligne ajoutée et le minimum ; 1024 px : pas de colonne', async () => {
    const user = userEvent.setup();
    screenWidth(1366);
    const { unmount } = render(
      <ToastProvider>
        <RestaurantMenu restaurant={FATIME} menu={MENU} />
      </ToastProvider>,
    );
    const column = screen.getByRole('complementary', { name: 'Votre panier' });
    expect(column).toHaveTextContent('Votre panier est vide. Touchez « + » pour ajouter un plat.');
    await user.click(screen.getByRole('button', { name: 'Ajouter Frites' }));
    expect(await within(column).findByText('Frites')).toBeInTheDocument();
    expect(within(column).getByText('Frites, 1 dans le panier')).toBeInTheDocument();
    expect(column.textContent?.replace(/\s/g, ' ')).toContain(
      'Plus que 4 000 FCFA pour le minimum.',
    );
    expect(within(column).getByRole('button', { name: /Il manque 4.000.FCFA/ })).toBeDisabled();
    unmount();

    screenWidth(1024);
    renderMenu();
    expect(screen.queryByRole('complementary', { name: 'Votre panier' })).toBeNull();
  });

  it('SPEC-041-03-SC12 — un panier de Le Sahel Grill sur la page de Chez Fatimé : « Votre panier est chez Le Sahel Grill »', async () => {
    screenWidth(1366);
    writeGuestCart(SAHEL_CART);
    renderMenu();
    const column = screen.getByRole('complementary', { name: 'Votre panier' });
    expect(
      await within(column).findByText('Votre panier est chez Le Sahel Grill'),
    ).toBeInTheDocument();
    expect(within(column).getByText('Brochettes')).toBeInTheDocument();
  });
});
