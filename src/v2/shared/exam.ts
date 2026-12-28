import { subjectDisplayLabel } from '../../lib/subject-names.ts';
import type { Tone } from '../lib/dates.ts';

export type Exam = { _id: string; title: string; subject?: string; subjects?: string[]; startDate: string; endDate: string; duration: number; totalQuestions: number; totalMarks: number; maxAttempts?: number; examType?: string; hideAvailabilityDates?: boolean;
  /** An exam whose days are over, given to an individual account to practise: it never closes. */ b2cPastPractice?: boolean;
  /** What is there to answer. `totalQuestions` may only be planned. */ questions?: { subject?: string }[]; /** Begun and not handed in. */ hasInProgressDraft?: boolean; resumeLimitReached?: boolean; /** Only said about one exam: its days are over. */ forceSubmitExam?: boolean; draftRemainingSeconds?: number; resumesRemaining?: number };

export const TYPES = [{ value: 'mains', label: 'Mains' }, { value: 'advanced', label: 'Advanced' }, { value: 'weekend', label: 'Weekend' }, { value: 'practice', label: 'Practice' }];
export const typeName = (t?: string) => TYPES.find((x) => x.value === t)?.label ?? '';
export const SUBJECTS = [['maths', 'Mathematics'], ['physics', 'Physics'], ['chemistry', 'Chemistry'], ['biology', 'Biology'], ['science', 'Science'], ['english', 'English'], ['hindi', 'Hindi'], ['social_science', 'Social Science']].map(([value, label]) => ({ value, label }));
export const subjectLabel = (s?: string) => SUBJECTS.find((x) => x.value === s)?.label ?? s ?? '';
/** Is this exam for this class? Without a class it is for every one. */
export const isExamOf = (e: { classNumber?: string; assignedClasses?: string[] }, c: { classNumber?: string }) => {
  const all = e.assignedClasses?.length ? e.assignedClasses : [e.classNumber ?? ''].filter(Boolean), digits = (t = '') => t.replace(/\D/g, '');
  return !all.length || all.some((x) => digits(x) === digits(c.classNumber));
};
export type State = 'coming' | 'open' | 'over';
export const stateOf = (e: Pick<Exam, 'startDate' | 'endDate'>, now = new Date()): State => (now < new Date(e.startDate) ? 'coming' : now > new Date(e.endDate) ? 'over' : 'open');
export const STATES: Record<State, [string, Tone]> = { coming: ['Coming', 'info'], open: ['Open now', 'warn'], over: ['Over', 'ok'] };
/** 'social_science', 'maths' and 'BIO' as people write them. */
export const subjectName = (stored = '') => subjectDisplayLabel(stored.replace(/_(?!\d+$)/g, ' '));
