// @vitest-environment jsdom
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, type MenuCategoryWithProducts, type ProductSummary } from '@djafat/sdk';
import { ToastProvider } from '@djafat/ui';
import { readGuestCart, writeGuestCart, type GuestCart } from '@/lib/guest-cart';
import { fakeApi, resetBrowser, resetFakeApi, signIn } from '@/test/fake-api';
import { RestaurantMenu, type MenuRestaurant } from './RestaurantMenu';

const nav = vi.hoisted(() => ({
  router: { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), refresh: vi.fn() },
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/restaurants/chez-fatime',
  useRouter: () => nav.router,
}));
vi.mock('@/lib/api', async () => ({ api: (await import('@/test/fake-api')).fakeApi }));

/**
 * Where each section's title is on screen (px from the window's top), for the menu's measure; the
 * category row ends at 110 px. `scrolled()` then tells the menu the page moved.
 */
const tops = new Map<string, number>();
function placeSections(positions: Record<string, number>) {
  tops.clear();
  for (const [id, top] of Object.entries(positions)) tops.set(id, top);
}
function scrolled() {
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}
/** jsdom measures everything as 0: only the sections and the row get a place. */
const ZERO = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 };
function fakeRect(this: Element): DOMRect {
  const el = this as HTMLElement;
  const id = el.dataset['categoryId'];
  if (id !== undefined && tops.has(id)) {
    const top = tops.get(id)!;
    return {
      top,
      bottom: top + 300,
      left: 0,
      right: 390,
      width: 390,
      height: 300,
      x: 0,
      y: top,
      toJSON: () => ({}),
    };
  }
  if (el.hasAttribute('data-menu-nav')) {
    return {
      top: 57,
      bottom: 110,
      left: 0,
      right: 390,
      width: 390,
      height: 53,
      x: 0,
      y: 57,
      toJSON: () => ({}),
    };
  }
  return { ...ZERO, toJSON: () => ({}) };
}

let scrollIntoView = vi.fn();
const money = (minor: string) => ({ minor, currency: 'XAF' });
const dish = (id: string, name: string, extra: Partial<ProductSummary> = {}): ProductSummary => ({
  id,
  slug: id,
  name,
  description: null,
  imageUrl: null,
  price: money('1000'),
  isAvailable: true,
  hasOptions: false,
  ...extra,
});
const category = (id: string, name: string, products: ProductSummary[]) => ({
  id,
  name,
  description: null,
  imageUrl: null,
  kind: null,
  icon: null,
  sortOrder: 0,
  products,
});
const MENU: MenuCategoryWithProducts[] = [
  category('grill', 'Grillades', [
    dish('p-poulet', 'Poulet braisé', { hasOptions: true, description: 'Demi ou entier' }),
    dish('p-poisson', 'Poisson braisé'),
  ]),
  category('desserts', 'Desserts', []),
  category('accomp', 'Accompagnements', [
    dish('p-frites', 'Frites'),
    dish('p-thiakry', 'Thiakry', { isAvailable: false }),
  ]),
  category('boissons', 'Boissons', [dish('p-bissap', 'Jus de bissap')]),
];
const FATIME: MenuRestaurant = {
  id: 'r-fatime',
  slug: 'chez-fatime',
  name: 'Chez Fatimé',
  availability: 'OPEN',
  minOrder: money('0'),
};
const SAHEL = { id: 'r-sahel', slug: 'sahel-grill', name: 'Le Sahel Grill' };

const guestFrites = (quantity: number, restaurant = { ...FATIME }): GuestCart => ({
  restaurant: { id: restaurant.id, slug: restaurant.slug, name: restaurant.name },
  items: [
    {
      productId: restaurant.id === 'r-sahel' ? 'p-brochettes' : 'p-frites',
      name: restaurant.id === 'r-sahel' ? 'Brochettes' : 'Frites',
      optionIds: [],
      optionNames: [],
      quantity,
      unitPriceMinor: '1000',
    },
  ],
});

function renderMenu(restaurant: MenuRestaurant = FATIME) {
  return render(
    <ToastProvider>
      <RestaurantMenu restaurant={restaurant} menu={MENU} />
    </ToastProvider>,
  );
}

beforeEach(() => {
  resetFakeApi();
  resetBrowser();
  tops.clear();
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(fakeRect);
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
    run(0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {});
  scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  for (const fn of Object.values(nav.router)) fn.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resetBrowser();
});

describe('SPEC-041-01 — la page d’un restaurant : onglets, recherche, restaurant fermé', () => {
  it('SPEC-041-01-SC01 — trois onglets dans « Catégories du menu » ; la deuxième section lue marque le deuxième', () => {
    renderMenu();
    const tabs = within(
      screen.getByRole('navigation', { name: 'Catégories du menu' }),
    ).getAllByRole('link');
    expect(tabs.map((t) => t.textContent)).toEqual(['Grillades', 'Accompagnements', 'Boissons']);
    expect(tabs[0]).toHaveAttribute('aria-current', 'true');

    // The page is long enough (not at its bottom): the title of « Accompagnements » has passed
    // under the row, the one of « Boissons » not yet.
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 5000,
      configurable: true,
    });
    placeSections({ grill: -400, accomp: 90, boissons: 700 });
    scrolled();
    expect(tabs[1]).toHaveAttribute('aria-current', 'true');
    expect(tabs[0]).not.toHaveAttribute('aria-current');
    expect(tabs[1]).toHaveAttribute('href', '#categorie-accomp');
  });

  it('SPEC-052-01-SC05 — l’icône d’une catégorie, dans son onglet et devant son titre ; son nom ne change pas', () => {
    render(
      <ToastProvider>
        <RestaurantMenu
          restaurant={FATIME}
          menu={MENU}
          icons={{ grill: <svg aria-hidden="true" data-testid="flame" /> }}
        />
      </ToastProvider>,
    );
    expect(screen.getAllByTestId('flame')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Grillades' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Grillades' })).toBeInTheDocument();
  });

  it('SPEC-041-01-SC02 — toucher le troisième onglet descend à sa section et lui donne le focus', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('link', { name: 'Boissons' }));
    const heading = screen.getByRole('heading', { level: 2, name: 'Boissons' });
    expect(heading).toHaveFocus();
    expect(scrollIntoView).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Boissons' })).toHaveAttribute('aria-current', 'true');

    // The page cannot bring « Boissons » under the row (its end): the touched tab stays marked…
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 5000,
      configurable: true,
    });
    placeSections({ grill: -400, accomp: 90, boissons: 480 });
    scrolled();
    expect(screen.getByRole('link', { name: 'Boissons' })).toHaveAttribute('aria-current', 'true');
    // …until the person scrolls themselves.
    act(() => {
      window.dispatchEvent(new Event('wheel'));
    });
    scrolled();
    expect(screen.getByRole('link', { name: 'Accompagnements' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('SPEC-041-01-SC03 — une catégorie vide n’a ni onglet ni section', () => {
    renderMenu();
    expect(screen.queryByRole('link', { name: 'Desserts' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Desserts' })).toBeNull();
  });

  it('SPEC-041-01-SC04 — « BRAISE » : les deux braisés, avec leur catégorie, et « 2 plats » annoncé', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Rechercher dans le menu' }));
    const field = screen.getByRole('searchbox', { name: 'Rechercher un plat' });
    expect(field).toHaveFocus();
    await user.type(field, 'BRAISE');
    expect(screen.getByRole('heading', { level: 3, name: 'Poulet braisé' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Poisson braisé' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 3, name: 'Frites' })).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Grillades' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Boissons' })).toBeNull();
    expect(screen.getByText('2 plats')).toHaveAttribute('aria-live', 'polite');
  });

  it('SPEC-041-01-SC05 — « pizza » : « Aucun plat ne correspond », « Effacer » rend tout', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Rechercher dans le menu' }));
    await user.type(screen.getByRole('searchbox', { name: 'Rechercher un plat' }), 'pizza');
    expect(within(screen.getByRole('status')).getByText('Aucun plat ne correspond')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Effacer' }));
    expect(screen.getByRole('searchbox', { name: 'Rechercher un plat' })).toHaveValue('');
    expect(screen.getByRole('heading', { level: 3, name: 'Frites' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Jus de bissap' })).toBeInTheDocument();
  });

  it('SPEC-041-01-SC06 — « Fermer la recherche » rend le menu et les onglets, le focus revient sur la loupe', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Rechercher dans le menu' }));
    await user.type(screen.getByRole('searchbox', { name: 'Rechercher un plat' }), 'bissap');
    expect(screen.queryByRole('heading', { level: 3, name: 'Frites' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Fermer la recherche' }));
    expect(screen.getByRole('heading', { level: 3, name: 'Frites' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Grillades' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rechercher dans le menu' })).toHaveFocus();
  });

  it('SPEC-041-01-SC07 — en pause : « Fermé temporairement », le menu se lit, chaque « + » est grisé', () => {
    renderMenu({ ...FATIME, availability: 'PAUSED' });
    expect(screen.getByText('Fermé temporairement')).toBeInTheDocument();
    expect(screen.getByText('Vous pouvez voir le menu.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Frites' })).toBeInTheDocument();
    const adds = screen.getAllByRole('button', { name: /^Ajouter / });
    expect(adds).toHaveLength(4);
    for (const add of adds) {
      expect(add).toBeDisabled();
      expect(add).toHaveAttribute('title', 'Restaurant fermé');
    }
  });

  it('SPEC-041-01-SC08 — fermé : « Fermé pour le moment », chaque « + » est grisé', () => {
    renderMenu({ ...FATIME, availability: 'CLOSED' });
    expect(screen.getByText('Fermé pour le moment')).toBeInTheDocument();
    for (const add of screen.getAllByRole('button', { name: /^Ajouter / })) {
      expect(add).toBeDisabled();
    }
  });
});

describe('SPEC-041-02 — ajouter sans quitter le menu', () => {
  it('SPEC-041-02-SC04 — un plat indisponible n’a pas de « + »', () => {
    renderMenu();
    expect(screen.getByText('Indisponible pour le moment')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ajouter Thiakry' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ajouter Frites' })).toBeInTheDocument();
  });

  it('SPEC-041-02-SC01 — « + » ajoute Frites, devient « − 1 + », la page reste, « Ajouté au panier · Annuler »', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ajouter Frites' }));
    expect(await screen.findByText('Frites, 1 dans le panier')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retirer un Frites' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajouter un Frites' })).toBeInTheDocument();
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Ajouté au panier');
    expect(within(toast).getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
    expect(nav.router.push).not.toHaveBeenCalled();
    expect(readGuestCart()?.items).toEqual([expect.objectContaining({ quantity: 1 })]);
  });

  it('SPEC-041-02-SC02 — 2 Frites : « + » puis « − », le compteur passe à 3 puis 2', async () => {
    const user = userEvent.setup();
    writeGuestCart(guestFrites(2));
    renderMenu();
    expect(await screen.findByText('Frites, 2 dans le panier')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ajouter un Frites' }));
    expect(await screen.findByText('Frites, 3 dans le panier')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retirer un Frites' }));
    expect(await screen.findByText('Frites, 2 dans le panier')).toBeInTheDocument();
    expect(readGuestCart()?.items[0]?.quantity).toBe(2);
  });

  it('SPEC-041-02-SC03 — « + » d’un plat avec options ouvre le plat, rien n’est ajouté', async () => {
    const user = userEvent.setup();
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ajouter Poulet braisé' }));
    expect(nav.router.push).toHaveBeenCalledWith('/restaurants/chez-fatime/products/p-poulet', {
      scroll: false,
    });
    expect(readGuestCart()).toBeNull();
  });

  it('SPEC-041-02-SC08 — « Annuler » rend 1 Frites et le message part', async () => {
    const user = userEvent.setup();
    writeGuestCart(guestFrites(1));
    renderMenu();
    await user.click(await screen.findByRole('button', { name: 'Ajouter un Frites' }));
    expect(await screen.findByText('Frites, 2 dans le panier')).toBeInTheDocument();
    await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Annuler' }));
    expect(await screen.findByText('Frites, 1 dans le panier')).toBeInTheDocument();
    expect(screen.queryByText('Ajouté au panier')).toBeNull();
    expect(readGuestCart()?.items[0]?.quantity).toBe(1);
  });

  it('SPEC-041-02-SC09 — panier de Le Sahel Grill : la fenêtre nomme les deux restaurants ; « Garder mon panier » ne change rien', async () => {
    const user = userEvent.setup();
    writeGuestCart(guestFrites(2, { ...FATIME, ...SAHEL }));
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ajouter Frites' }));
    const dialog = await screen.findByRole('dialog', { name: 'Commencer un nouveau panier ?' });
    expect(dialog).toHaveTextContent(
      'Votre panier contient des plats de Le Sahel Grill. Le vider et commencer chez Chez Fatimé ?',
    );
    const buttons = within(dialog).getAllByRole('button');
    const keep = within(dialog).getByRole('button', { name: 'Garder mon panier' });
    const replace = within(dialog).getByRole('button', { name: 'Vider et ajouter' });
    expect(buttons.indexOf(keep)).toBeLessThan(buttons.indexOf(replace));
    await user.click(keep);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(readGuestCart()?.restaurant.id).toBe('r-sahel');
    expect(readGuestCart()?.items[0]?.quantity).toBe(2);
  });

  it('SPEC-041-02-SC10 — « Vider et ajouter » : seul Frites de Chez Fatimé, « Ajouté au panier » sans « Annuler »', async () => {
    const user = userEvent.setup();
    writeGuestCart(guestFrites(2, { ...FATIME, ...SAHEL }));
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ajouter Frites' }));
    const dialog = await screen.findByRole('dialog', { name: 'Commencer un nouveau panier ?' });
    await user.click(within(dialog).getByRole('button', { name: 'Vider et ajouter' }));
    expect(await screen.findByText('Frites, 1 dans le panier')).toBeInTheDocument();
    expect(readGuestCart()?.restaurant.id).toBe('r-fatime');
    expect(readGuestCart()?.items.map((i) => i.name)).toEqual(['Frites']);
    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Ajouté au panier');
    expect(within(toast).queryByRole('button', { name: 'Annuler' })).toBeNull();
  });

  it('SPEC-041-02-SC11 — client connecté : le même compteur et le même « Annuler »', async () => {
    const user = userEvent.setup();
    signIn();
    const cartWith = (quantity: number) => ({
      cart: {
        id: 'c-1',
        restaurantId: 'r-fatime',
        currency: 'XAF',
        status: 'active',
        items: [
          {
            id: 'i-1',
            productId: 'p-frites',
            name: 'Frites',
            quantity,
            unitPrice: money('1000'),
            options: [],
          },
        ],
      },
    });
    fakeApi.cart.addItem.mockResolvedValue(cartWith(1));
    fakeApi.cart.removeItem.mockResolvedValue({ cart: null });
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ajouter Frites' }));
    expect(await screen.findByText('Frites, 1 dans le panier')).toBeInTheDocument();
    expect(fakeApi.cart.addItem).toHaveBeenCalledWith(
      expect.objectContaining({ productId: 'p-frites', quantity: 1, selectedOptionIds: [] }),
    );
    await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(fakeApi.cart.removeItem).toHaveBeenCalledWith('i-1'));
    expect(await screen.findByRole('button', { name: 'Ajouter Frites' })).toBeInTheDocument();
  });

  it('SPEC-041-02 R2 — client connecté : un second « − » attend le premier, rien n’est perdu ni compté deux fois (revue FEAT-041 #15)', async () => {
    const user = userEvent.setup();
    signIn();
    const cartWith = (quantity: number) => ({
      cart: {
        id: 'c-1',
        restaurantId: 'r-fatime',
        currency: 'XAF',
        status: 'active',
        items: [
          {
            id: 'i-1',
            productId: 'p-frites',
            name: 'Frites',
            quantity,
            unitPrice: money('1000'),
            options: [],
          },
        ],
      },
    });
    fakeApi.cart.getCart.mockResolvedValue(cartWith(3));
    let answer: (value: ReturnType<typeof cartWith>) => void = () => {};
    fakeApi.cart.updateItem.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    renderMenu();
    expect(await screen.findByText('Frites, 3 dans le panier')).toBeInTheDocument();
    const minus = screen.getByRole('button', { name: 'Retirer un Frites' });
    await user.click(minus);
    expect(minus).toBeDisabled();
    await user.click(minus);
    expect(fakeApi.cart.updateItem).toHaveBeenCalledTimes(1);
    expect(fakeApi.cart.updateItem).toHaveBeenCalledWith('i-1', { quantity: 2 });
    await act(async () => {
      answer(cartWith(2));
      await Promise.resolve();
    });
    expect(await screen.findByText('Frites, 2 dans le panier')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retirer un Frites' })).toBeEnabled();
  });

  it('SPEC-041-02-SC12 — le serveur refuse : pas de compteur, pas d’« Ajouté », le message d’échec', async () => {
    const user = userEvent.setup();
    signIn();
    fakeApi.cart.addItem.mockRejectedValue(
      new ApiClientError({ status: 503, code: 'UNKNOWN', message: 'down' }),
    );
    renderMenu();
    await user.click(screen.getByRole('button', { name: 'Ajouter Frites' }));
    expect(
      await screen.findByText(/Impossible d.ajouter ce plat\. Réessayez dans un instant\./),
    ).toBeInTheDocument();
    expect(screen.queryByText('Ajouté au panier')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ajouter Frites' })).toBeInTheDocument();
  });
});

describe('SPEC-041-03 — « − » à 1 sur le menu', () => {
  it('SPEC-041-03-SC03 — « − » à 1 ouvre « Retirer ce plat ? » ; rien ne part avant « Retirer »', async () => {
    const user = userEvent.setup();
    writeGuestCart(guestFrites(1));
    renderMenu();
    await user.click(await screen.findByRole('button', { name: 'Retirer un Frites' }));
    const dialog = await screen.findByRole('dialog', { name: 'Retirer ce plat ?' });
    expect(dialog).toHaveTextContent('Frites');
    expect(readGuestCart()?.items).toHaveLength(1);
    await user.click(within(dialog).getByRole('button', { name: 'Retirer' }));
    const add = await screen.findByRole('button', { name: 'Ajouter Frites' });
    expect(readGuestCart()).toBeNull();
    // SPEC-041-03 UI: « − » is gone with its line — the focus goes to the dish's « + » in its place.
    await waitFor(() => expect(add).toHaveFocus());
  });
});
