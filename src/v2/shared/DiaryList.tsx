import { useState, type ReactNode } from 'react';
import { format, parseISO } from 'date-fns';
import { Button } from '../kit/basics';
import { dayKey } from '../lib/dates';
import { shortName } from './people';

export type Entry = {
  _id: string; classId: { _id: string; classNumber?: string; section?: string } | null; classDisplay?: string; forDate: string; title?: string; content: string;
};
export const entryDay = (e: Entry) => format(parseISO(dayKey(e.forDate)), 'EEE, d MMM yyyy');

/** What teachers wrote about the work of a day, the newest on top. `end`: buttons for an entry. */
export function DiaryList({ rows, end }: { rows: Entry[]; end?: (e: Entry) => ReactNode }) {
  const [all, setAll] = useState(false), first = all ? rows : rows.slice(0, 10);
  return <>
    <ul className="diary">{first.map((e) => (
      <li key={e._id}>
        <p>{[entryDay(e), e.classId ? `Class ${shortName(e.classId)}` : e.classDisplay].filter(Boolean).join(', ')}</p>
        {e.title && <h3>{e.title}</h3>}
        <p className="diary-text">{e.content}</p>
        {end?.(e)}
      </li>
    ))}</ul>
    {rows.length > first.length && <div className="card-actions"><Button look="plain" onClick={() => setAll(true)}>Show all {rows.length}</Button></div>}
  </>;
}
