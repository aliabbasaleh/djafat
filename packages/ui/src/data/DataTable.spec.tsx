import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CARDS_QUERY, DataTable, Pagination, type Column } from './DataTable.js';

// FEAT-048 — docs/features/FEAT-048-resto-fin-du-plan (SPEC-048-05, R-24): the consoles' one table.

interface Row {
  readonly id: string;
  readonly code: string;
  readonly status: string;
}
const ROWS: readonly Row[] = [
  { id: 'o-1', code: 'DJ-1', status: 'Livrée' },
  { id: 'o-2', code: 'DJ-2', status: 'Annulée' },
];
const COLUMNS: readonly Column<Row>[] = [
  { header: 'Code', render: (row) => row.code },
  { header: 'Statut', render: (row) => row.status },
  { header: '', render: (row) => <button type="button">Voir {row.code}</button> },
];

/** A window whose width is under 600 px (`true`) or not. */
function phone(narrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: narrow && query === CARDS_QUERY,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}
const show = () =>
  render(<DataTable columns={COLUMNS} rows={ROWS} keyFor={(row: Row) => row.id} />);

afterEach(() => vi.unstubAllGlobals());

describe('SPEC-048-05 — the shared table', () => {
  it('SPEC-048-05-SC01 — from 600 px: a table, its headers, one line per row, in a box of its own', () => {
    phone(false);
    show();
    const table = screen.getByRole('table');
    const headers = within(table).getAllByRole('columnheader');
    expect(headers.map((th) => th.textContent)).toEqual(['Code', 'Statut', '']);
    for (const th of headers) expect(th).toHaveAttribute('scope', 'col');
    // The header line, then one per row.
    const lines = within(table).getAllByRole('row').slice(1);
    expect(
      lines.map((line) =>
        within(line)
          .getAllByRole('cell')
          .map((cell) => cell.textContent),
      ),
    ).toEqual([
      ['DJ-1', 'Livrée', 'Voir DJ-1'],
      ['DJ-2', 'Annulée', 'Voir DJ-2'],
    ]);
    expect(table.parentElement?.className).toMatch(/scroll/);
    const css = readFileSync(join(__dirname, 'DataTable.module.css'), 'utf8');
    expect(css).toMatch(/\.scroll \{[^}]*overflow-x: auto/);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('SPEC-048-05-SC02 — under 600 px: a card per row, the first column its title, « en-tête : valeur », the actions last', () => {
    phone(true);
    show();
    expect(screen.queryByRole('table')).toBeNull();
    const cards = screen.getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    const [first] = cards;
    expect(first?.firstElementChild).toHaveTextContent(/^DJ-1$/);
    expect(within(first as HTMLElement).getByRole('term')).toHaveTextContent(/^Statut$/);
    expect(within(first as HTMLElement).getByRole('definition')).toHaveTextContent(/^Livrée$/);
    expect(first?.lastElementChild).toContainElement(
      screen.getByRole('button', { name: 'Voir DJ-1' }),
    );
  });

  it('SPEC-048-05-SC03 — 45 results by 20: « Page 1 / 3 — 45 résultats », the next page asked, off at both ends', () => {
    const onPageChange = vi.fn();
    const { rerender } = render(
      <Pagination page={1} limit={20} total={45} onPageChange={onPageChange} />,
    );
    const button = (name: string) => screen.getByRole('button', { name });
    expect(screen.getByText('Page 1 / 3 — 45 résultats')).toBeInTheDocument();
    expect(button('Précédent')).toBeDisabled();
    fireEvent.click(button('Suivant'));
    expect(onPageChange).toHaveBeenCalledWith(2);

    rerender(<Pagination page={3} limit={20} total={45} onPageChange={onPageChange} />);
    expect(button('Suivant')).toBeDisabled();
    expect(button('Précédent')).toBeEnabled();

    rerender(<Pagination page={1} limit={20} total={0} onPageChange={onPageChange} />);
    expect(screen.getByText('Page 1 / 1 — 0 résultat')).toBeInTheDocument();
    expect(button('Suivant')).toBeDisabled();
  });

  it('SPEC-048-05-SC04 — no other table component in the two consoles: each takes the kit’s by its `ui-client`', () => {
    const apps = join(__dirname, '..', '..', '..', '..', 'apps');
    for (const app of ['admin', 'restaurant']) {
      const src = join(apps, app, 'src');
      const files = readdirSync(src, { recursive: true, encoding: 'utf8' });
      expect(files.length).toBeGreaterThan(20);
      expect(files.filter((file) => file.includes('DataTable'))).toEqual([]);
      const own = files
        .filter((file) => /\.tsx?$/.test(file))
        .filter((file) =>
          /function (DataTable|Pagination)\b/.test(readFileSync(join(src, file), 'utf8')),
        );
      expect(own).toEqual([]);
      const client = readFileSync(join(src, 'components', 'ui-client.tsx'), 'utf8');
      expect(client).toMatch(/\bDataTable\b/);
      expect(client).toMatch(/\bPagination\b/);
    }
  });
});
