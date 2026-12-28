import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { sortBy, type SortDir } from '../lib/text';
import { useIsMobile } from '@/hooks/use-mobile';
import { Button } from './basics';
import { Select } from './Select';

export type Column<T> = {
  key: string;
  head: string;
  cell: (row: T) => ReactNode;
  /** Give this to make the column sortable. */
  sort?: (row: T) => string | number | null | undefined;
  /** Left out on a phone, where a row shows only the facts you choose by. */
  wideOnly?: true;
};

/**
 * One table for all portals. The first column is the name of the row, the last one can hold its buttons (empty head).
 * On a phone every row becomes a small card; the roles keep it a table for screen readers.
 */
export function DataTable<T>({ label, columns, rows, rowKey, empty, step = 20 }: {
  label: string; columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; empty: ReactNode; step?: number;
}) {
  const [order, setOrder] = useState<{ key: string; dir: SortDir } | null>(null);
  const [shown, setShown] = useState(step);
  const phone = useIsMobile();
  const count = useRef<HTMLParagraphElement>(null);
  const sorted = useMemo(() => {
    const by = columns.find((c) => c.key === order?.key)?.sort;
    return by && order ? sortBy(rows, by, order.dir) : rows;
    // `columns` is written in place by most screens; the order is by key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, order]);
  const more = () => {
    if (shown + step >= rows.length) count.current?.focus(); // the button goes away
    setShown(shown + step);
  };
  const sortable = columns.filter((c) => c.sort);
  const turn = (key: string) => setOrder((o) => (o?.key === key && o.dir === 'up' ? { key, dir: 'down' } : { key, dir: 'up' }));
  if (rows.length === 0) return <>{empty}</>;
  return (
    <>
      {phone && sortable.length > 0 && rows.length > 1 && (
        <div className="table-sort">
          <Select label="Sort by" value={order ? `${order.key} ${order.dir}` : ''} placeholder="As listed"
            options={sortable.flatMap((c) => [{ value: `${c.key} up`, label: `${c.head}, low to high` }, { value: `${c.key} down`, label: `${c.head}, high to low` }])}
            onChange={(v) => { const [key, dir] = v.split(' '); setOrder({ key, dir: dir as SortDir }); }} />
        </div>
      )}
      <div className="table-scroll">
        <table role="table" aria-label={label}>
          <thead role="rowgroup">
            <tr role="row">
              {columns.map((c) => {
                const dir = order?.key === c.key ? order.dir : null;
                const Arrow = dir === 'up' ? ArrowUp : dir === 'down' ? ArrowDown : ChevronsUpDown;
                return (
                  <th key={c.key} role="columnheader" scope="col" aria-sort={dir ? (dir === 'up' ? 'ascending' : 'descending') : undefined}>
                    {c.sort && !phone ? <button type="button" onClick={() => turn(c.key)}>{c.head}<Arrow aria-hidden="true" /></button> : c.head || <span className="only-readers">Actions</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {sorted.slice(0, shown).map((row) => (
              <tr key={rowKey(row)} role="row">
                {columns.map((c) => (phone && c.wideOnly ? null : <td key={c.key} role="cell" data-head={c.head}>{c.cell(row)}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-foot">
        <p className="soft" aria-live="polite" ref={count} tabIndex={-1}>Showing {Math.min(shown, rows.length)} of {rows.length}</p>
        {shown < rows.length && <Button look="plain" small onClick={more}>Show {Math.min(step, rows.length - shown)} more</Button>}
      </div>
    </>
  );
}
