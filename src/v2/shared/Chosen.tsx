import { useState, type ReactNode } from 'react';
import { Button } from '../kit/basics';

/** Rows that are ticked. Those that a filter hides stay ticked: `ChosenBar` says so, and the window that acts on them names them all. */
export function useChosen<T>(all: T[], idOf: (row: T) => string) {
  const [ids, setIds] = useState<string[]>([]), without = (rows: T[]) => { const gone = rows.map(idOf); return (now: string[]) => now.filter((id) => !gone.includes(id)); };
  return {
    picked: all.filter((r) => ids.includes(idOf(r))), has: (row: T) => ids.includes(idOf(row)), none: () => setIds([]),
    add: (rows: T[]) => setIds((now) => [...new Set([...now, ...rows.map(idOf)])]), drop: (rows: T[]) => setIds(without(rows)),
  };
}
export type Chosen<T> = ReturnType<typeof useChosen<T>>;

export const Tick = <T,>({ of, row, name }: { of: Chosen<T>; row: T; name: string }) => (
  <input type="checkbox" className="tick" aria-label={`Choose ${name}`} checked={of.has(row)} onChange={() => (of.has(row) ? of.drop([row]) : of.add([row]))} />
);

/** How many are ticked, and what to do with them. `rows`: those of the list now. `offer`: also before the first one is ticked. */
export function ChosenBar<T>({ of, rows, offer, children }: { of: Chosen<T>; rows: T[]; offer?: boolean; children: ReactNode }) {
  const n = of.picked.length, hidden = of.picked.filter((p) => !rows.includes(p)).length;
  if (!n && !offer) return null;
  return (
    <div className="chosen">
      <b role="status">{n ? `${n} chosen` : 'Nobody chosen'}{hidden > 0 && `, ${hidden === n ? 'none of them' : `${hidden} not`} in this list`}</b>
      {n > 0 && children}
      {rows.some((r) => !of.has(r)) && <Button look="quiet" small onClick={() => of.add(rows)}>Choose all {rows.length}</Button>}
      {n > 0 && <Button look="quiet" small onClick={of.none}>Choose none</Button>}
    </div>
  );
}
