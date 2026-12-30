import { subjectName, type Exam } from '../shared/exam.ts';
import { dayKey } from '../lib/dates.ts';
import { boardSubjects, type SubjectGroup } from '../shared/board-subjects.ts';

/** An exam as the office sees it. */
export type OfficeExam = Exam & { description?: string; instructions?: string; board: string; classNumber?: string; assignedClasses?: string[]; isAllBoards?: boolean; isSchoolSpecific?: boolean; targetSchools?: ({ _id: string; schoolName?: string; fullName?: string } | string)[]; createdAt?: string; actualQuestionCount?: number; actualMarksSum?: number };

/** Too many marks for the whole exam. It must not even be sent: to make room, the server may set all other questions to 1 mark without a word. */
export const noRoom = (whole: number | undefined, used: number, marks: number) => (whole && used + marks > whole ? `It does not fit: the exam has ${whole} marks in all, and its questions have ${used} already. Give this one fewer marks, or give the exam more.` : '');


export const classesOf = (e: Pick<OfficeExam, 'assignedClasses' | 'classNumber'>) => [...new Set((e.assignedClasses?.length ? e.assignedClasses : [e.classNumber ?? '']).filter(Boolean))].sort((a, b) => +a - +b);
export const schoolIds = (e: Pick<OfficeExam, 'targetSchools'>) => (e.targetSchools ?? []).map((s) => (typeof s === 'string' ? s : s._id));

export type ForWhom = 'board' | 'all' | 'schools';
export type ExamForm = { title: string; examType: string; description: string; whom: ForWhom; board: string; schools: string[]; classes: string[]; subjects: string[]; attempts: string; duration: string; questions: string; marks: string; fromDay: string; fromTime: string; toDay: string; toTime: string; instructions: string };
const time = (d: string) => { const at = new Date(d); return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`; };
export const examForm = (e?: OfficeExam): ExamForm => (e ? {
  title: e.title, examType: e.examType ?? 'mains', description: e.description ?? '', whom: e.isSchoolSpecific ? 'schools' : e.isAllBoards ? 'all' : 'board', board: e.board, schools: schoolIds(e), classes: classesOf(e), subjects: e.subjects?.length ? e.subjects : e.subject ? [e.subject] : [],
  attempts: String(e.maxAttempts ?? 1), duration: String(e.duration), questions: String(e.totalQuestions), marks: String(e.totalMarks), fromDay: dayKey(e.startDate), fromTime: time(e.startDate), toDay: dayKey(e.endDate), toTime: time(e.endDate), instructions: e.instructions ?? '',
} : { title: '', examType: 'mains', description: '', whom: 'board', board: 'CBSE', schools: [], classes: [], subjects: [], attempts: '1', duration: '60', questions: '', marks: '', fromDay: '', fromTime: '09:00', toDay: '', toTime: '18:00', instructions: '' });

export const subjectsAddress = (f: Pick<ExamForm, 'board' | 'classes' | 'whom'>) => boardSubjects(f.board, f.classes, f.whom === 'all');
/** What to show, and which chosen ones still count. `saved`: an exam keeps the subjects it has, its questions use them. */
export function offeredSubjects(groups: SubjectGroup[], chosen: string[], saved: string[] = []) {
  const offered = groups.flatMap((g) => g.subjects.map((s) => s.value)), extra = saved.filter((s) => !offered.includes(s));
  return { chosen: chosen.filter((s) => offered.includes(s) || extra.includes(s)),
    groups: extra.length ? [...groups, { title: 'Saved with this exam', subjects: extra.map((value) => ({ value, name: subjectName(value) })) }] : groups };
}

const at = (day: string, t: string) => new Date(`${day}T${t || '00:00'}`);
/** `there`: the questions that are in it already. The plan cannot be smaller. */
export function examMistakes(f: ExamForm, there = { questions: 0, marks: 0 }): Partial<Record<keyof ExamForm, string>> {
  const least = (v: string, n: number, why: string) => (+v < 1 ? 'Write a number, at least 1.' : +v < n ? why : '');
  const all: Partial<Record<keyof ExamForm, string>> = {
    title: f.title.trim() ? '' : 'Write the name.', schools: f.whom === 'schools' && !f.schools.length ? 'Choose at least one school.' : '', classes: f.classes.length ? '' : 'Choose at least one class.', subjects: f.subjects.length ? '' : 'Choose at least one subject.',
    duration: least(f.duration, 1, ''), attempts: least(f.attempts, 1, ''), questions: least(f.questions, there.questions, `It has ${there.questions} questions already.`), marks: least(f.marks, there.marks, `Its questions give ${there.marks} marks already.`),
    fromDay: f.fromDay ? '' : 'Choose the day.', toDay: !f.toDay ? 'Choose the day.' : f.fromDay && at(f.toDay, f.toTime) <= at(f.fromDay, f.fromTime) ? 'It ends before it opens.' : '',
  };
  return Object.fromEntries(Object.entries(all).filter(([, t]) => t));
}
export const examBody = (f: ExamForm) => ({
  title: f.title.trim(), description: f.description.trim(), examType: f.examType, classNumber: f.classes[0], assignedClasses: f.classes, subject: f.subjects[0], subjects: f.subjects, maxAttempts: +f.attempts, board: f.board, duration: +f.duration, totalQuestions: +f.questions, totalMarks: +f.marks, instructions: f.instructions.trim(),
  startDate: at(f.fromDay, f.fromTime).toISOString(), endDate: at(f.toDay, f.toTime).toISOString(), isSchoolSpecific: f.whom === 'schools', isAllBoards: f.whom === 'all', targetSchools: f.whom === 'schools' ? f.schools : [],
});

/** Title the office sees on the copy, unless they change it. */
export const copyTitle = (title: string) => `${title.trim()} (Copy)`;
export type DuplicateForm = { title: string; fromDay: string; fromTime: string; toDay: string; toTime: string };
export const duplicateForm = (e: Pick<OfficeExam, 'title' | 'startDate' | 'endDate'>): DuplicateForm => ({
  title: copyTitle(e.title), fromDay: dayKey(e.startDate), fromTime: time(e.startDate), toDay: dayKey(e.endDate), toTime: time(e.endDate),
});
export function duplicateMistakes(f: DuplicateForm): Partial<Record<keyof DuplicateForm, string>> {
  const all: Partial<Record<keyof DuplicateForm, string>> = {
    title: f.title.trim() ? '' : 'Write the name.',
    fromDay: f.fromDay ? '' : 'Choose the day.',
    toDay: !f.toDay ? 'Choose the day.' : f.fromDay && at(f.toDay, f.toTime) <= at(f.fromDay, f.fromTime) ? 'It ends before it opens.' : '',
  };
  return Object.fromEntries(Object.entries(all).filter(([, t]) => t));
}
export const duplicateBody = (f: DuplicateForm) => ({ title: f.title.trim(), startDate: at(f.fromDay, f.fromTime).toISOString(), endDate: at(f.toDay, f.toTime).toISOString() });
/** The copied window is open now: students of those schools and classes can see the exam at once. */
export const copiedWindowOpen = (f: DuplicateForm, now = new Date()) => {
  if (!f.fromDay || !f.toDay || Object.keys(duplicateMistakes(f)).length) return false;
  const start = at(f.fromDay, f.fromTime), end = at(f.toDay, f.toTime);
  return now >= start && now <= end;
};
export const questionsOn = (e: Pick<OfficeExam, 'actualQuestionCount' | 'questions'>, loaded?: number) => loaded ?? e.actualQuestionCount ?? e.questions?.length ?? 0;

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | undefined => (v && typeof v === 'object' ? v as Rec : undefined);
const idOf = (v: unknown) => { const o = rec(v), id = o?._id ?? o?.id; return id != null && String(id).trim() ? String(id) : ''; };
/** The new exam id, whichever shape the server used. */
export function copiedExamId(answer: unknown): string {
  const a = rec(answer); if (!a) return '';
  const data = rec(a.data) ?? a;
  return idOf(data.exam) || idOf(data) || idOf(a.exam) || idOf(a);
}
