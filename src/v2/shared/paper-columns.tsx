import type { Column } from '../kit/DataTable';
import { subjectsIn, type Sheet } from './papers';

const oneDigit = (n: number) => Math.round(n * 10) / 10;
/** Marks of a test on paper: each subject, all together, and the place. */
export const scoreColumns = <T extends Sheet>(rows: T[]): Column<T>[] => [
  ...subjectsIn(rows).map(([key, head]): Column<T> => ({ key, head, wideOnly: true, sort: (r) => r[key].marks, cell: (r) => (
    <span className="person"><span>{r[key].marks}<small>{r[key].r} right, {r[key].w} wrong</small></span></span>
  ) })),
  { key: 'total', head: 'Marks', sort: (r) => r.totalMarks, cell: (r) => r.totalMarks },
  { key: 'percent', head: 'Percent', sort: (r) => r.percentage, cell: (r) => `${oneDigit(r.percentage)}%` },
  { key: 'rank', head: 'Rank', sort: (r) => r.finalRank ?? r.testRank ?? undefined, cell: (r) => r.finalRank ?? r.testRank ?? '–' },
];
