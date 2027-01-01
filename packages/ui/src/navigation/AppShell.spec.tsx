import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppShell, type AppShellProps } from './AppShell.js';

let pathname = '/r';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const IMG = { src: '/logo.png', width: 2023, height: 777 };
const ICON = { src: '/icon.png', width: 1254, height: 1254 };
const RESTO: AppShellProps['groups'] = [
  {
    items: [
      {
        label: 'Commandes',
        href: '/r',
        exact: true,
        icon: 'receipt-text',
        badge: { count: 2, label: (n) => `${n} nouvelles commandes` },
      },
      { label: 'Menu', href: '/r/menu', icon: 'book-open' },
      { label: 'Historique', href: '/r/history', icon: 'history' },
      { label: 'Horaires', href: '/r/hours', icon: 'clock' },
      { label: 'Relevé', href: '/r/wallet', icon: 'wallet' },
      { label: 'Profil', href: '/r/profile', icon: 'store' },
      { label: 'Papiers', href: '/r/papers', icon: 'file-text' },
      { label: 'Support', href: '/r/support', icon: 'circle-question-mark' },
    ],
  },
];
const ADMIN: AppShellProps['groups'] = [
  {
    items: [
      {
        label: 'Tableau de bord',
        shortLabel: 'Accueil',
        href: '/admin',
        exact: true,
        icon: 'layout-dashboard',
      },
    ],
  },
  {
    title: 'Opérations',
    items: [
      {
        label: 'Demandes',
        href: '/admin/applications',
        icon: 'clipboard-check',
        badge: { count: 3, label: (n) => `${n} demandes à vérifier` },
      },
      {
        label: 'Livreurs',
        href: '/admin/couriers',
        icon: 'bike',
        badge: { count: 0, label: (n) => `${n} livreurs` },
      },
    ],
  },
  {
    title: 'Finance',
    items: [
      {
        label: 'Versements livreurs',
        href: '/admin/payouts',
        icon: 'hand-coins',
        badge: { count: 120, label: (n) => `${n} versements à envoyer` },
      },
    ],
  },
];

function shell(props: Partial<AppShellProps> = {}) {
  const onSignOut = vi.fn();
  render(
    <AppShell
      logoSrc={IMG}
      iconSrc={ICON}
      appName="Restaurant"
      homeHref="/r"
      groups={RESTO}
      tabs={['/r', '/r/menu', '/r/history']}
      mid="rail"
      context={{
        title: 'Chez Fatimé',
        status: { label: 'Ouvert', tone: 'success', href: '/r/profile' },
      }}
      account={{ name: 'Restaurateur Test', role: 'Compte restaurant', onSignOut }}
      {...props}
    >
      <p>Contenu de la page</p>
    </AppShell>,
  );
  return { onSignOut };
}

const tabBar = () => screen.getByRole('navigation', { name: 'Onglets' });
const side = () => screen.getByRole('navigation', { name: 'Navigation principale' });

beforeEach(() => {
  pathname = '/r';
});

describe('AppShell — le menu commun des consoles', () => {
  it('SPEC-026-01-SC01 — téléphone avec onglets : barre du haut (logo, contexte) et onglets puis « Plus »', () => {
    shell();
    const top = screen.getByRole('banner');
    expect(within(top).getByRole('link', { name: 'DJAFAT Restaurant — accueil' })).toHaveAttribute(
      'href',
      '/r',
    );
    expect(within(top).getByText('Chez Fatimé')).toBeInTheDocument();
    expect(within(top).getByRole('link', { name: 'Ouvert' })).toHaveAttribute('href', '/r/profile');
    const tabs = within(tabBar()).getAllByRole('link');
    expect(tabs.map((l) => l.getAttribute('href'))).toEqual(['/r', '/r/menu', '/r/history']);
    expect(within(tabBar()).getByRole('button', { name: 'Plus' })).toBeInTheDocument();
  });

  it('SPEC-026-01-SC02 — « Plus » ouvre les autres entrées, la personne connectée et « Déconnexion »', async () => {
    const { onSignOut } = shell();
    await userEvent.click(within(tabBar()).getByRole('button', { name: 'Plus' }));
    const panel = await screen.findByRole('dialog', { name: 'Plus' });
    expect(
      within(panel)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Horaires', 'Relevé', 'Profil', 'Papiers', 'Support']);
    expect(within(panel).getByText('Restaurateur Test')).toBeInTheDocument();
    // FEAT-026-VIS03: the role under the name, then « Déconnexion » as a row of its own.
    expect(within(panel).getByText('Compte restaurant')).toBeInTheDocument();
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    await userEvent.click(within(panel).getByRole('button', { name: 'Déconnexion' }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('SPEC-026-01-SC03 — sans onglets : le bouton « Menu » ouvre toutes les entrées avec leurs groupes', async () => {
    pathname = '/admin';
    shell({
      appName: 'Admin',
      homeHref: '/admin',
      groups: ADMIN,
      tabs: undefined,
      mid: 'sidebar',
      context: undefined,
      account: { name: 'Admin Test', onSignOut: vi.fn() },
    });
    expect(screen.queryByRole('navigation', { name: 'Onglets' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByText('Admin')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }));
    const panel = await screen.findByRole('dialog', { name: 'Menu' });
    expect(within(panel).getByText('Opérations')).toBeInTheDocument();
    expect(within(panel).getByText('Finance')).toBeInTheDocument();
    expect(
      within(panel)
        .getAllByRole('link')
        .map((l) => l.getAttribute('href')),
    ).toEqual(['/admin', '/admin/applications', '/admin/couriers', '/admin/payouts']);
    expect(within(panel).getByRole('button', { name: 'Déconnexion' })).toBeInTheDocument();
  });

  it('SPEC-026-01-SC04 — Échap et le bouton de fermeture ferment le panneau et rendent le focus au bouton', async () => {
    shell();
    const plus = within(tabBar()).getByRole('button', { name: 'Plus' });
    await userEvent.click(plus);
    await screen.findByRole('dialog', { name: 'Plus' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(plus).toHaveFocus());

    await userEvent.click(plus);
    const panel = await screen.findByRole('dialog', { name: 'Plus' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Fermer' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(plus).toHaveFocus());
  });

  it('SPEC-026-01-SC04 — choisir une entrée ferme le panneau', async () => {
    shell();
    await userEvent.click(within(tabBar()).getByRole('button', { name: 'Plus' }));
    const panel = await screen.findByRole('dialog', { name: 'Plus' });
    await userEvent.click(within(panel).getByRole('link', { name: 'Horaires' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('SPEC-026-01-SC05 — forme « rail » : chaque entrée avec son nom court, et « Quitter » qui se lit « Déconnexion »', () => {
    pathname = '/admin';
    shell({
      appName: 'Admin',
      homeHref: '/admin',
      groups: ADMIN,
      tabs: undefined,
      mid: 'rail',
      context: undefined,
    });
    const nav = side();
    expect(within(nav).getByText('Accueil')).toBeInTheDocument();
    const rail = nav.closest('aside')!;
    expect(rail).toHaveAttribute('data-mid', 'rail');
    expect(within(rail).getByRole('button', { name: 'Déconnexion' })).toHaveTextContent('Quitter');
  });

  it('SPEC-026-01-SC06 — menu latéral : logo, nom de la console, contexte, entrées et titres, personne, déconnexion', () => {
    pathname = '/admin';
    shell({
      appName: 'Admin',
      homeHref: '/admin',
      groups: ADMIN,
      tabs: undefined,
      mid: 'sidebar',
      context: undefined,
      account: { name: 'Admin Test', onSignOut: vi.fn() },
    });
    const aside = side().closest('aside')!;
    expect(aside).toHaveAttribute('data-mid', 'sidebar');
    expect(within(aside).getByRole('link', { name: 'DJAFAT Admin — accueil' })).toBeInTheDocument();
    expect(within(aside).getByText('Opérations')).toBeInTheDocument();
    expect(within(aside).getByText('Admin Test')).toBeInTheDocument();
    expect(within(aside).getByRole('button', { name: 'Déconnexion' })).toBeInTheDocument();
  });

  it("SPEC-026-01-SC07 — l'entrée de la page ouverte porte aria-current, une page de détail allume sa liste", () => {
    pathname = '/admin/applications/courier/7d1c';
    shell({
      appName: 'Admin',
      homeHref: '/admin',
      groups: ADMIN,
      tabs: undefined,
      mid: 'sidebar',
      context: undefined,
    });
    const nav = side();
    expect(within(nav).getByRole('link', { name: /^Demandes/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Tableau de bord' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('SPEC-026-01-SC08 — compteurs : caché à 0, « 3 » lu avec sa phrase, « 99+ »', () => {
    pathname = '/admin';
    shell({
      appName: 'Admin',
      homeHref: '/admin',
      groups: ADMIN,
      tabs: undefined,
      mid: 'sidebar',
      context: undefined,
    });
    const nav = side();
    expect(
      within(nav).getByRole('link', { name: 'Demandes, 3 demandes à vérifier' }),
    ).toHaveTextContent('Demandes3');
    expect(within(nav).getByRole('link', { name: 'Livreurs' })).toHaveTextContent(/^Livreurs$/);
    expect(
      within(nav).getByRole('link', { name: 'Versements livreurs, 120 versements à envoyer' }),
    ).toHaveTextContent('99+');
  });

  it('SPEC-026-01-SC09 — le premier arrêt au clavier est « Aller au contenu », vers le contenu', async () => {
    shell();
    await userEvent.tab();
    const skip = screen.getByRole('link', { name: 'Aller au contenu' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#contenu');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenu');
    expect(within(screen.getByRole('main')).getByText('Contenu de la page')).toBeInTheDocument();
  });

  it('SPEC-026-01 « Erreurs et cas limites » — sans nom, « Mon compte »', async () => {
    shell({ account: { name: null, onSignOut: vi.fn() } });
    await userEvent.click(within(tabBar()).getByRole('button', { name: 'Plus' }));
    const panel = await screen.findByRole('dialog', { name: 'Plus' });
    expect(within(panel).getByText('Mon compte')).toBeInTheDocument();
  });
});

describe('AppShell — l’état en interrupteur (FEAT-032, SPEC-032-04 R1)', () => {
  it('SPEC-032-04-SC01 — un interrupteur nommé par l’état, allumé quand ouvert, dans la barre et dans l’encadré ; un toucher appelle la console', async () => {
    const onToggle = vi.fn();
    shell({
      context: {
        title: 'Chez Fatimé',
        status: { label: 'Ouvert', tone: 'success', toggle: { on: true, onToggle } },
      },
    });
    const switches = screen.getAllByRole('switch', { name: 'Ouvert' });
    expect(switches).toHaveLength(2);
    for (const s of switches) expect(s).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByRole('link', { name: 'Ouvert' })).not.toBeInTheDocument();
    await userEvent.click(within(screen.getByRole('banner')).getByRole('switch'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('SPEC-032-04-SC02 — en pause : éteint, nommé « En pause »', () => {
    shell({
      context: {
        title: 'Chez Fatimé',
        status: { label: 'En pause', tone: 'neutral', toggle: { on: false, onToggle: vi.fn() } },
      },
    });
    for (const s of screen.getAllByRole('switch', { name: 'En pause' })) {
      expect(s).toHaveAttribute('aria-checked', 'false');
    }
  });

  it('SPEC-032-04-SC03 — indisponible pour l’équipe : `aria-disabled`, et le toucher arrive à la console, qui dit pourquoi', async () => {
    const onToggle = vi.fn();
    shell({
      context: {
        title: 'Chez Fatimé',
        status: {
          label: 'Ouvert',
          tone: 'success',
          toggle: { on: true, onToggle, disabled: true },
        },
      },
    });
    const top = within(screen.getByRole('banner')).getByRole('switch', { name: 'Ouvert' });
    expect(top).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(top);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

// FEAT-047 — docs/features/FEAT-047-admin-fin-du-plan (SPEC-047-05 R1, SPEC-047-06 R3 and R6).
describe('AppShell — la recherche et la bannière de la console admin (FEAT-047)', () => {
  function admin(props: Partial<AppShellProps> = {}) {
    pathname = '/admin';
    return shell({
      appName: 'Admin',
      homeHref: '/admin',
      groups: ADMIN,
      tabs: undefined,
      mid: 'sidebar',
      context: undefined,
      account: { name: 'Admin Test', onSignOut: vi.fn() },
      ...props,
    });
  }

  it('SPEC-047-05-SC06 — « Rechercher » dans la barre du haut et sous le logo, avec son raccourci, quand la console le donne', async () => {
    const onOpen = vi.fn();
    admin({ search: { onOpen, shortcut: { label: 'Ctrl K', keys: 'Control+K' } } });
    const inTop = within(screen.getByRole('banner')).getByRole('button', { name: 'Rechercher' });
    const aside = side().closest('aside')!;
    const inSide = within(aside).getByRole('button', { name: 'Rechercher' });
    expect(inTop).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    expect(inSide).toHaveAttribute('aria-keyshortcuts', 'Control+K');
    expect(inTop).toHaveAttribute('aria-haspopup', 'dialog');
    expect(within(inSide).getByText('Ctrl K').tagName).toBe('KBD');
    await userEvent.click(inTop);
    await userEvent.click(inSide);
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('SPEC-047-05-SC06 — sans `search`, aucun bouton « Rechercher » (la console des restaurants)', () => {
    shell();
    expect(screen.queryByRole('button', { name: 'Rechercher' })).toBeNull();
  });

  it('SPEC-047-06-SC04 — la bannière est le premier élément du contenu, avant la page', () => {
    admin({ banner: <p role="status">Vous êtes hors connexion. Vérifiez votre réseau.</p> });
    const main = screen.getByRole('main');
    expect(main.firstElementChild).toHaveTextContent(
      'Vous êtes hors connexion. Vérifiez votre réseau.',
    );
    expect(main.lastElementChild).toHaveTextContent('Contenu de la page');
  });

  it('SPEC-047-06-SC04 — sans bannière, le contenu est la page seule, comme aujourd’hui', () => {
    shell();
    const main = screen.getByRole('main');
    expect(main.children).toHaveLength(1);
    expect(main.firstElementChild).toHaveTextContent('Contenu de la page');
  });
});

// FEAT-051 — docs/features/FEAT-051-finir-le-front-avant-les-essais (SPEC-051-04 R5).
describe('AppShell — la cloche des consoles (FEAT-051)', () => {
  const NOTICES: NonNullable<AppShellProps['bell']>['notices'] = [
    {
      id: 'a',
      icon: 'circle-x',
      tone: 'danger',
      title: 'Commande DJF-1042 annulée',
      detail: '2 × Poulet braisé',
      when: 'il y a 2 min',
      unread: true,
    },
    {
      id: 'b',
      icon: 'bike',
      title: 'Commande DJF-1040 : livreur trouvé',
      when: 'il y a 20 min',
      unread: false,
      onOpen: vi.fn(),
    },
  ];

  it('SPEC-051-04-SC05 — une cloche dans la barre du haut et dans la colonne, avec le nombre de non lues ; aucune sans `bell`', () => {
    shell({ bell: { notices: NOTICES, onRead: vi.fn() } });
    const name = 'Notifications, 1 non lue';
    const top = within(screen.getByRole('banner')).getByRole('button', { name });
    expect(top).toHaveAttribute('aria-haspopup', 'dialog');
    expect(within(side().closest('aside')!).getByRole('button', { name })).toBeInTheDocument();
  });

  it('SPEC-051-04-SC05, SPEC-047-05-SC01 — avec une loupe, la cloche vient avant elle : la loupe reste au bord droit', () => {
    shell({ bell: { notices: NOTICES, onRead: vi.fn() }, search: { onOpen: vi.fn() } });
    const names = within(screen.getByRole('banner'))
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'));
    expect(names.slice(-2)).toEqual(['Notifications, 1 non lue', 'Rechercher']);
  });

  it('SPEC-051-04-SC05 — sans `bell`, aucune cloche', () => {
    shell();
    expect(screen.queryByRole('button', { name: /Notifications/ })).toBeNull();
  });

  it('SPEC-051-04-SC06 — le panneau : chaque ligne, ce qui n’est pas lu ; fermé, tout est lu', async () => {
    const onRead = vi.fn();
    shell({ bell: { notices: NOTICES, note: 'Gardées 24 h.', onRead } });
    await userEvent.click(
      within(screen.getByRole('banner')).getByRole('button', { name: /Notifications/ }),
    );
    const panel = screen.getByRole('dialog', { name: 'Notifications' });
    expect(within(panel).getByText('2 × Poulet braisé')).toBeInTheDocument();
    expect(within(panel).getAllByText(', non lue')).toHaveLength(1);
    expect(within(panel).getByText('Gardées 24 h.')).toBeInTheDocument();
    expect(onRead).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onRead).toHaveBeenCalledTimes(1);
  });

  it('SPEC-051-04-SC06 — une ligne qui mène quelque part ferme le panneau, puis ouvre', async () => {
    const onRead = vi.fn();
    shell({ bell: { notices: NOTICES, onRead } });
    await userEvent.click(
      within(screen.getByRole('banner')).getByRole('button', { name: /Notifications/ }),
    );
    await userEvent.click(screen.getByRole('button', { name: /livreur trouvé/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onRead).toHaveBeenCalledTimes(1);
    expect(NOTICES[1]!.onOpen).toHaveBeenCalledTimes(1);
  });

  it('SPEC-051-04-SC06 — rien à montrer : c’est dit', async () => {
    shell({ bell: { notices: [], onRead: vi.fn() } });
    await userEvent.click(
      within(screen.getByRole('banner')).getByRole('button', { name: 'Notifications' }),
    );
    expect(screen.getByText('Aucune notification pour le moment.')).toBeInTheDocument();
  });
});
