import { useState } from 'react';
import { Chip } from '../kit/basics';
import { DataTable, type Column } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Empty } from '../kit/States';
import { classWords, typedWords } from '../lib/text';
import { scoreColumns } from './paper-columns';
import type { Sheet } from './papers';

/** The answer sheets of one test on paper. `last`: a column with buttons. */
export function SheetTable({ rows, last }: { rows: Sheet[]; last?: Column<Sheet> }) {
  const [typed, setTyped] = useState(''), [which, setWhich] = useState<'all' | 'open'>('all'), open = rows.filter((r) => !r.userId), words = typedWords(typed);
  const list = (which === 'open' && open.length ? open : rows).filter((r) => words.every((w) => `${r.candidateName} ${r.candidateId} ${r.student?.fullName ?? ''}`.toLowerCase().includes(w)));
  return <>
    <div className="find-line"><SearchBox label="Name or number" value={typed} onChange={setTyped} />{open.length > 0 && <Segment label="Which sheets" value={which} onChange={setWhich}
      options={[{ value: 'all', label: `All (${rows.length})` }, { value: 'open', label: `Without a student (${open.length})` }]} />}</div>
    <DataTable<Sheet> label="Results" rows={list} rowKey={(r) => r._id} empty={<Empty picture="paper" title="No sheet fits" text="Try another name or number." />} columns={[
      { key: 'name', head: 'On the sheet', sort: (r) => r.candidateName, cell: (r) => <span className="person"><span><b>{r.candidateName || '–'}</b><small>{r.candidateId}</small></span></span> },
      { key: 'student', head: 'Student', sort: (r) => r.student?.fullName, cell: (r) => (r.student ? <span className="person"><span>{r.student.fullName}<small>{r.student.classNumber && `${classWords(r.student.classNumber)}${r.student.section}`}</small></span></span> : <Chip tone="warn">No student</Chip>) },
      ...scoreColumns(rows), ...(last ? [last] : [])]} />
  </>;
}
