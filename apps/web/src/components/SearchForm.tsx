import type { ListRestaurantsParams } from '@djafat/sdk';
import { cx } from '@djafat/ui';
import { Button } from '@/components/ui-client';
import { SearchSuggestField } from '@/components/site/SearchSuggestField';
import styles from './SearchForm.module.css';

type SortKey = NonNullable<ListRestaurantsParams['sort']>;

/**
 * Plain `GET` form — no client JS required to search (docs/20 §40, carried into docs/21 §14:
 * low-bandwidth first). Submitting reloads the target route with the new query string; the server
 * component there reads `searchParams` and re-queries PostgreSQL.
 * FEAT-027 (SPEC-027-02 R6): the field proposes the bar's suggestions as one types.
 * FEAT-043 (SPEC-043-04 point 1, FEAT-043-Q20): the list's filters moved to its row of chips; a new
 * search there keeps « Ouvert maintenant » and the sort chosen (`keep`, hidden fields).
 */
export function SearchForm({
  action,
  defaultSearch,
  keep,
}: {
  readonly action: string;
  readonly defaultSearch?: string | undefined;
  readonly keep?: { readonly openNow: boolean; readonly sort?: SortKey | undefined } | undefined;
}) {
  return (
    <form action={action} method="get" className={cx(styles['form'])} role="search">
      <div className={cx(styles['searchRow'])}>
        <SearchSuggestField
          label="Rechercher un restaurant ou un plat"
          defaultValue={defaultSearch ?? ''}
        />
        <Button type="submit">Rechercher</Button>
      </div>
      {keep?.openNow && <input type="hidden" name="openNow" value="true" />}
      {keep?.sort && keep.sort !== 'recommended' && (
        <input type="hidden" name="sort" value={keep.sort} />
      )}
    </form>
  );
}
