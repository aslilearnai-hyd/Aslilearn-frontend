import { parseISO } from 'date-fns';
import { dayKey, dayWords } from '../lib/dates.ts';

export type Score = { r: number; w: number; l: number; marks: number };
export type Batch = { _id: string; testNo?: string; testTitle?: string; testDate?: string | null; rowCount: number; assignedCount: number; unassignedCount?: number; sourceFileName?: string; createdAt: string };
export type Pupil = { _id: string; fullName: string; email: string; classNumber: string; section: string };
export type Sheet = { _id: string; candidateId: string; candidateName: string; maths: Score; physics: Score; chemistry: Score; biology: Score; totalQuestions: number; correct: number; wrong: number; left: number; totalMarks: number; percentage: number; testRank: number | null; finalRank: number | null; userId: string | null; student: Pupil | null };
export const SUBJECTS = [['maths', 'Maths'], ['physics', 'Physics'], ['chemistry', 'Chemistry'], ['biology', 'Biology']] as const;
/** Only the subjects of this test. */
export const subjectsIn = (rows: Sheet[]) => SUBJECTS.filter(([key]) => rows.some((x) => x[key].r || x[key].w || x[key].l || x[key].marks));
export const testName = (b: Pick<Batch, 'testTitle' | 'testNo' | 'sourceFileName'>) => b.testTitle || (b.testNo ? `Test ${b.testNo}` : b.sourceFileName || 'Test on paper');
/** Its day, or the one on which it came. */
export const testDay = (b: Batch) => (b.testDate ? dayWords(parseISO(dayKey(b.testDate))) : `sent on ${dayWords(b.createdAt)}`);
