import { enrichExamResultsWithAttempts, type SchoolAnalysisExamResult } from '../../lib/school-performance-analysis-data.ts';
import { dayKey } from '../lib/dates.ts';

export type Result = SchoolAnalysisExamResult & { _id: string; userId: { _id: string; fullName: string } | null; completedAt: string };
export type Try = Result & { userId: { _id: string; fullName: string }; attemptNumber: number; percent: number; classId: string };
type Pupil = { _id: string; assignedClass?: string | null };

/** Of the students who are here now, each try with its number. The percent comes from the marks: the stored one can be older. */
export function triesOf(rows: Result[], pupils: Pupil[]): Try[] {
  const here = new Map(pupils.map((p) => [p._id, p]));
  return enrichExamResultsWithAttempts(rows.filter((r) => r.userId && here.has(r.userId._id))).map((r) => ({
    ...r, percent: r.totalMarks ? (100 * (r.obtainedMarks ?? 0)) / r.totalMarks : r.percentage ?? 0, classId: here.get(r.userId!._id)!.assignedClass ?? '',
  }) as Try);
}

export type Which = 'best' | 'all' | `${number}`;
/** `from` and `to` are days here, both included. The best comes first; `best` is one line for each student. */
export function chosenTries(all: Try[], o: { cls: string; which: Which; from: string; to: string }): Try[] {
  const day = (t: Try) => dayKey(new Date(t.completedAt));
  const rows = all.filter((t) => (!o.cls || t.classId === o.cls) && (!o.from || day(t) >= o.from) && (!o.to || day(t) <= o.to)
    && (o.which === 'best' || o.which === 'all' || t.attemptNumber === Number(o.which)))
    .sort((a, b) => b.percent - a.percent || a.completedAt.localeCompare(b.completedAt)), seen = new Set<string>();
  return o.which !== 'best' ? rows : rows.filter((t) => !seen.has(t.userId._id) && seen.add(t.userId._id));
}
/** Equal marks, equal place. */
export const placeOf = (rows: Try[], t: Try) => rows.findIndex((x) => x.percent === t.percent) + 1;
