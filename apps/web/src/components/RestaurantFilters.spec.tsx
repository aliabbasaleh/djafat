// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CATEGORIES } from '@/test/fake-api';
import { RestaurantFilters } from './RestaurantFilters';

vi.mock('next/navigation', () => ({
  usePathname: () => '/restaurants',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const SHEET = 'Trier les restaurants';

/** The kit picks its layout from `matchMedia`: a computer (≥ 905 px) or, without it, a phone. */
function asComputer() {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query === '(min-width: 905px)',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

/** The row's links and buttons, in the page's order, by their text. */
function controls(row: HTMLElement): Array<string | null> {
  return [...row.querySelectorAll('a, button')].map((el) => el.textContent);
}

describe('SPEC-043-04 — la rangée de filtres', () => {
  it('SPEC-043-04-SC01 — « Ouvert maintenant », « Trier : Recommandés », puis une puce par catégorie, dans l’ordre du serveur', () => {
    render(<RestaurantFilters filters={{ openNow: false }} categories={CATEGORIES} />);
    const row = screen.getByRole('navigation', { name: 'Filtres' });
    const found = controls(row);
    expect(found).toEqual([
      'Ouvert maintenant',
      'Trier : Recommandés',
      'Pizzas',
      'Grillades',
      'Boissons',
    ]);
    expect(within(row).getByRole('link', { name: 'Ouvert maintenant' })).not.toHaveAttribute(
      'aria-current',
    );
    // Q17: the default sort reads, without the chosen look.
    expect(within(row).getByRole('button', { name: 'Trier : Recommandés' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
  });

  it('SPEC-043-04 « Erreurs » — sans catégories (GET /categories en échec) : seulement « Ouvert maintenant » et « Trier »', () => {
    render(<RestaurantFilters filters={{ openNow: false }} categories={[]} />);
    const row = screen.getByRole('navigation', { name: 'Filtres' });
    expect(controls(row)).toEqual(['Ouvert maintenant', 'Trier : Recommandés']);
  });

  it('SPEC-043-04-SC02 — « Ouvert maintenant » : un lien qui met openNow=true, puis, choisi et annoncé, qui l’enlève', () => {
    const { rerender } = render(
      <RestaurantFilters filters={{ openNow: false, sort: 'rating' }} categories={CATEGORIES} />,
    );
    const off = screen.getByRole('link', { name: 'Ouvert maintenant' });
    expect(off).toHaveAttribute('href', '/restaurants?openNow=true&sort=rating');
    expect(off).not.toHaveAttribute('aria-current');

    rerender(
      <RestaurantFilters filters={{ openNow: true, sort: 'rating' }} categories={CATEGORIES} />,
    );
    const on = screen.getByRole('link', { name: 'Ouvert maintenant' });
    expect(on).toHaveAttribute('aria-current', 'true');
    expect(on).toHaveAttribute('href', '/restaurants?sort=rating');
  });

  it('SPEC-043-04-SC03 — sur téléphone, « Trier » ouvre par le bas « Trier les restaurants » : les quatre choix, le tri du moment marqué ; choisir ferme', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <RestaurantFilters filters={{ openNow: false }} categories={CATEGORIES} />,
    );
    const trigger = screen.getByRole('button', { name: 'Trier : Recommandés' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const sheet = await screen.findByRole('dialog', { name: SHEET });
    expect(sheet).toHaveAttribute('aria-modal', 'true'); // the kit's Drawer (focus trap, backdrop)
    const choices = within(sheet).getAllByRole('link');
    expect(choices.map((link) => link.textContent)).toEqual([
      'Recommandés',
      'Mieux notés',
      'Plus rapides',
      'Nom (A → Z)',
    ]);
    expect(choices[0]).toHaveAttribute('aria-current', 'true');
    expect(choices[1]).not.toHaveAttribute('aria-current');
    expect(choices[1]).toHaveAttribute('href', '/restaurants?sort=rating');

    choices[1]!.addEventListener('click', (event) => event.preventDefault());
    await user.click(choices[1]!);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: SHEET })).toBeNull());

    // The page, re-rendered by the server from the address, says the new sort.
    rerender(
      <RestaurantFilters filters={{ openNow: false, sort: 'rating' }} categories={CATEGORIES} />,
    );
    expect(screen.getByRole('button', { name: 'Trier : Mieux notés' })).toBeInTheDocument();
  });

  it('SPEC-043-04-SC04 — sur ordinateur, « Trier » ouvre un menu sous la puce ; Échap le ferme et rend le focus à la puce', async () => {
    asComputer();
    const user = userEvent.setup();
    render(<RestaurantFilters filters={{ openNow: false }} categories={CATEGORIES} />);
    const trigger = screen.getByRole('button', { name: 'Trier : Recommandés' });
    await user.click(trigger);

    const menu = await screen.findByRole('dialog', { name: SHEET });
    expect(menu).not.toHaveAttribute('aria-modal'); // the kit's Popover, anchored to the chip
    // Anchored: the menu and the chip share the kit's anchor.
    expect(menu.parentElement).toContainElement(trigger);
    expect(within(menu).getAllByRole('link')).toHaveLength(4);

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: SHEET })).toBeNull());
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('SPEC-043-04-SC05 — une catégorie : un lien qui cherche son nom et garde « Ouvert maintenant » ; choisie quand la recherche est son nom', () => {
    const { rerender } = render(
      <RestaurantFilters filters={{ openNow: true, search: 'poulet' }} categories={CATEGORIES} />,
    );
    const pizzas = screen.getByRole('link', { name: 'Pizzas' });
    expect(pizzas).toHaveAttribute('href', '/restaurants?openNow=true&search=Pizzas');
    expect(pizzas).not.toHaveAttribute('aria-current');

    rerender(
      <RestaurantFilters filters={{ openNow: true, search: 'Pizzas' }} categories={CATEGORIES} />,
    );
    expect(screen.getByRole('link', { name: 'Pizzas' })).toHaveAttribute('aria-current', 'true');
    // One at a time.
    expect(screen.getByRole('link', { name: 'Grillades' })).not.toHaveAttribute('aria-current');
  });

  it('SPEC-043-04-SC06 — la catégorie choisie mène à la liste sans recherche, le tri gardé', () => {
    render(
      <RestaurantFilters
        filters={{ openNow: false, search: 'Pizzas', sort: 'name' }}
        categories={CATEGORIES}
      />,
    );
    expect(screen.getByRole('link', { name: 'Pizzas' })).toHaveAttribute(
      'href',
      '/restaurants?sort=name',
    );
    expect(screen.getByRole('button', { name: 'Trier : Nom (A → Z)' })).toBeInTheDocument();
  });
});
