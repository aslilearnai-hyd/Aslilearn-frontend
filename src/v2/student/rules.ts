import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import type { DailyPlayStatus } from '@/lib/quiz-play-stats';
import type { CalendarEvent } from '../kit/EventCalendar';
import { examDays, liveDays, schoolDays, type SchoolEvent } from '../shared/calendar.ts';
import type { Live } from '../shared/live.ts';
import type { News } from '../frame/News';
import { dayKey, dueLabel, type Tone } from '../lib/dates.ts';
import { plural } from '../lib/text.ts';
import { subjectName, type Exam } from '../shared/exam.ts';
import { isLesson, lessonsBySubject, subjectOf, type Content } from '../shared/lesson.ts';

export type Handed = {
  _id: string; homeworkId: { _id: string; title: string } | null; subjectId?: { _id: string; name: string } | null; submissionLink: string; description?: string;
  submittedAt: string; gradedAt?: string; grade?: number; feedback?: string;
};
export type Rank = { resultId: string; examId: string; rank: number; totalStudents: number; percentile: number };
export type Result = { _id: string; examId: string; examTitle: string; percentage: number; obtainedMarks: number; totalMarks: number; completedAt: string; totalQuestions?: number; correctAnswers?: number; subjectWiseScore?: Record<string, { correct?: number; total?: number }> };
export type StudentSubject = { _id: string; name: string; description?: string; mergedSubjectIds?: string[] };

/** `id` is missing for an exam in a subject the student does not have. */
export type SubjectProgress = { id?: string; name: string; percent: number };

export type SavedLesson = { completed?: boolean; contentId: { _id: string } | null };
/** Lessons a student ticked. `touched` = ticked or unticked again: something is known about it. */
export type Finished = { done: Set<string>; touched: Set<string> };
/** The server keeps the tick of each lesson, so every device shows the same. This browser's own list only fills in what the server never heard of. */
export function finishedLessons(saved: SavedLesson[], here: string[]): Finished {
  const known = new Map(saved.flatMap((s) => (s.contentId ? [[s.contentId._id, Boolean(s.completed)] as const] : [])));
  for (const id of here) if (!known.has(id)) known.set(id, true);
  return { done: new Set([...known].filter(([, done]) => done).map(([id]) => id)), touched: new Set(known.keys()) };
}

/**
 * How far a student is in each subject: right answers in exams, and lessons finished in the library.
 * Both known: the middle of the two.
 */
export function subjectProgress(results: Result[], subjects: StudentSubject[], contents: Content[], finished: Finished): SubjectProgress[] {
  const exams = new Map<string, SubjectProgress & { right: number; all: number }>();
  for (const r of results)
    for (const [key, s] of Object.entries(r.subjectWiseScore ?? {})) {
      const own = subjectOf(key, subjects);
      const name = own?.name ?? subjectName(key);
      const sum = exams.get(own?._id ?? name) ?? { id: own?._id, name, percent: 0, right: 0, all: 0 };
      sum.right += s.correct || 0; sum.all += s.total || 0;
      sum.percent = sum.all ? Math.round((sum.right / sum.all) * 100) : 0;
      exams.set(own?._id ?? name, sum);
    }
  const list = new Map<string, SubjectProgress>([...exams].map(([k, { id, name, percent }]) => [k, { id, name, percent }]));
  for (const [id, lessons] of lessonsBySubject(subjects, contents)) {
    if (!lessons.some((c) => finished.touched.has(c._id))) continue;
    const read = Math.round((lessons.filter((c) => finished.done.has(c._id)).length / lessons.length) * 100);
    const exam = list.get(id);
    list.set(id, exam ? { ...exam, percent: Math.round((exam.percent + read) / 2) } : { id, name: subjects.find((s) => s._id === id)!.name, percent: read });
  }
  return [...list.values()];
}

/** Nothing known: no number. It must never be saved as 0. */
export const overall = (list: SubjectProgress[]) => (list.length ? Math.round(list.reduce((n, p) => n + p.percent, 0) / list.length) : null);

/** The overall number to save for the teachers, or null: nothing known, an answer is missing, or it is saved already. */
export const progressToSave = (ready: boolean, total: number | null, saved: number | null | undefined) => (ready && total !== null && total !== saved ? total : null);

/** Share of library items and quizzes that are finished. Homework does not count. Nothing to finish: no number. */
export function efficiency(contents: Content[], quizzes: Pick<Quiz, 'percent'>[], done: Set<string>): number | null {
  const items = contents.filter(isLesson);
  const all = items.length + quizzes.length;
  const finished = items.filter((c) => done.has(c._id)).length + quizzes.filter((q) => q.percent !== null).length;
  return all ? Math.round((finished / all) * 100) : null;
}

/** `gone`: the teacher took the homework away; what was handed in, and its mark, stay. */
export type Work = Content & { handed?: Handed; late: boolean; gone: boolean };
/** Homework with what was handed in. Open work: soonest day first. Handed in: every one the server keeps, newest first. */
export function homework(contents: Content[], handed: Handed[], now = new Date()): { open: Work[]; done: Work[] } {
  const given = contents.filter((c) => c.type.toLowerCase() === 'homework')
    .map((c): Work => ({ ...c, gone: false, late: Boolean(c.deadline) && differenceInCalendarDays(parseISO(dayKey(c.deadline!)), now) < 0 }));
  const byId = new Map(given.map((w) => [w._id, w]));
  const answered = new Set(handed.map((h) => h.homeworkId?._id));
  const day = (w: Work) => (w.deadline ? dayKey(w.deadline) : '9999');
  return {
    open: given.filter((w) => !answered.has(w._id)).sort((a, b) => day(a).localeCompare(day(b))),
    done: [...handed].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).map((h) => ({
      ...(byId.get(h.homeworkId?._id ?? '') ?? { _id: h.homeworkId?._id ?? h._id, title: h.homeworkId?.title ?? 'Homework', type: 'Homework', subject: h.subjectId, late: false, gone: true }), handed: h,
    })),
  };
}

const daysLeft = (w: Work, now: Date) => (w.deadline ? differenceInCalendarDays(parseISO(dayKey(w.deadline)), now) : null);
/** Late for more than two weeks: stays on My work, in a group of its own. */
export const isOld = (w: Work, now = new Date()) => (daysLeft(w, now) ?? 0) < -14;
/** Due in the next 7 days, or late but not old. */
export const dueSoon = (open: Work[], now = new Date()) => open.filter((w) => { const left = daysLeft(w, now); return left !== null && left <= 7 && !isOld(w, now); });

/** `empty`: the questions are not uploaded yet. */
export type ExamState = 'open' | 'coming' | 'over' | 'done' | 'empty';
const triesOf = (e: Pick<Exam, '_id'>, results: Pick<Result, 'examId'>[]) => results.filter((r) => String(r.examId) === e._id).length;
export const isDone = (e: Pick<Exam, '_id' | 'maxAttempts'>, results: Pick<Result, 'examId'>[]) => triesOf(e, results) >= (e.maxAttempts ?? 1);
/** A practice exam has no last day. For one exam the server says itself whether its days are over. */
const isClosed = (e: Exam, now: Date) => e.forceSubmitExam ?? (!e.hideAvailabilityDates && !e.b2cPastPractice && now > new Date(e.endDate));
/** After its end a started exam can still be handed in for as long as it lasts, at least half an hour. */
const isTooLate = (e: Exam, now: Date) => isClosed(e, now) && now.getTime() > new Date(e.endDate).getTime() + Math.max(30, e.duration) * 60_000;
/** A started exam that cannot go on: only what is saved can be handed in. */
export const mustHandIn = (e: Exam, now = new Date()) => Boolean(e.hasInProgressDraft && (e.resumeLimitReached || isClosed(e, now)));
export function examState(e: Exam, results: Pick<Result, 'examId'>[], now = new Date()): ExamState {
  if (isDone(e, results)) return 'done';
  if (e.hasInProgressDraft) return isTooLate(e, now) ? 'over' : 'open';
  if (!e.hideAvailabilityDates && !e.b2cPastPractice && now < new Date(e.startDate)) return 'coming';
  return isClosed(e, now) ? 'over' : e.questions?.length === 0 ? 'empty' : 'open';
}

/** Quizzes from the class library and from the quiz bank, as one list: the daily one first. */
export type BankQuiz = { _id: string; title?: string; subject?: string | { name?: string } | null; totalQuestions?: number; dailyPickCount?: number; questionBankSource?: string; activityType?: string; startDate?: string; scheduledDate?: string; deadline?: string; hasAttempted?: boolean; isCompleted?: boolean; bestScore?: number; latestScore?: number };
/** From the dashboard answer. `score` is null until the first try. */
export type LibraryQuiz = { _id: string; title?: string; subject?: string; questionCount: number; totalPoints?: number; attempted: boolean; score: number | null };
export type Quiz = { id: string; title: string; subject: string; questions: number; daily: boolean; path: string; day?: string; percent: number | null };
const share = (score: number, of: number | undefined) => Math.round(Number(of) > 0 ? (score / Number(of)) * 100 : Math.min(100, score));
export function quizList(bank: BankQuiz[], library: LibraryQuiz[]): Quiz[] {
  const fromBank = bank.map((q): Quiz => {
    const daily = q.questionBankSource === 'daily-quiz-xlsx' || q.activityType === 'daily';
    return {
      id: q._id, daily, path: `/iq-rank-boost/quiz/${q._id}`, title: q.title || (daily ? 'Daily quiz' : 'Quiz'),
      subject: (typeof q.subject === 'string' ? q.subject : q.subject?.name) || '',
      questions: (daily && Number(q.dailyPickCount)) || Number(q.totalQuestions) || 0,
      day: q.startDate || q.scheduledDate || q.deadline,
      percent: q.hasAttempted || q.isCompleted ? share(Number(q.bestScore ?? q.latestScore) || 0, 100) : null,
    };
  });
  const fromLibrary = library.map((q): Quiz => ({
    id: q._id, daily: false, path: `/quiz/${q._id}`, title: q.title || 'Quiz', subject: q.subject && q.subject !== 'Unknown' ? q.subject : '', questions: q.questionCount,
    percent: q.attempted ? share(q.score ?? 0, q.totalPoints) : null,
  }));
  return [...fromBank, ...fromLibrary].sort((x, y) => Number(y.daily) - Number(x.daily));
}

/** What a thing is, is shown by its picture. The colour says how urgent it is, and nothing else. */
export const PICTURE = { Homework: 'notebook', Exam: 'paper', Quiz: 'bulb' } as const;
/** What to do now, most urgent first. */
export type Task = { id: string; kind: 'Homework' | 'Exam' | 'Quiz'; title: string; note: string; mark: { text: string; tone: Tone }; path: string; action: string };
export function nextTasks({ open, exams, results, quizzes, dailyDone }: { open: Work[]; exams: Exam[]; results: Pick<Result, 'examId'>[]; quizzes: Quiz[]; dailyDone: boolean }, now = new Date()): Task[] {
  const work = dueSoon(open, now).map((w): Task => ({ id: w._id, kind: 'Homework', title: w.title, note: w.subject?.name ?? 'Homework', mark: dueLabel(w.deadline!, now), path: `/student/homework?id=${w._id}`, action: 'Open homework' }));
  const urgent = work.filter((t) => t.mark.tone === 'bad');
  const tests = exams.filter((e) => !e.b2cPastPractice && examState(e, results, now) === 'open').map((e): Task => ({ id: e._id, kind: 'Exam', title: e.title, note: `${plural(e.totalQuestions, 'question')}, ${plural(e.duration, 'minute')}`, mark: { text: 'Open now', tone: 'warn' }, path: `/student-exams?examId=${e._id}`, action: 'Open exam' }));
  const daily = dailyDone ? undefined : quizzes.find((q) => q.daily);
  const quiz: Task[] = daily ? [{ id: daily.id, kind: 'Quiz', title: daily.title, note: plural(daily.questions, 'question'), mark: { text: 'Daily quiz', tone: 'info' }, path: daily.path, action: 'Start quiz' }] : [];
  return [...urgent, ...tests, ...quiz, ...work.filter((t) => t.mark.tone !== 'bad')];
}

/** Exams (first and last day), homework, quizzes with a day, live classes and school events. Each event's id is its own; `path` is where a tap leads. */
export function calendarEvents({ exams, results, open, quizzes, live, school }: { exams: Exam[]; results: Pick<Result, 'examId'>[]; open: Work[]; quizzes: Quiz[]; live: Live[]; school: SchoolEvent[] }, now = new Date()): CalendarEvent[] {
  return [
    ...exams.filter((e) => !e.hideAvailabilityDates && !e.b2cPastPractice).flatMap((e) => examDays({ ...e, id: e._id, tone: examState(e, results, now) === 'open' ? 'warn' : 'info', path: `/student-exams?examId=${e._id}` })),
    ...open.filter((w) => w.deadline).map((w) => ({ id: w._id, title: w.title, day: w.deadline!, tone: dueLabel(w.deadline!, now).tone, kind: 'Homework due', note: w.subject?.name, path: `/student/homework?id=${w._id}` })),
    ...quizzes.filter((q) => q.day && q.percent === null).map((q) => ({ id: q.id, title: q.title, day: q.day!, tone: 'info' as const, kind: 'Quiz', note: q.subject, path: q.path })),
    ...liveDays(live, '/student/live'), ...schoolDays(school),
  ];
}

/** The last 7 days of the daily quiz, today last. */
export function quizWeek(status: DailyPlayStatus | undefined, now = new Date()): { day: string; score: number | null; done: boolean }[] {
  const byDay = new Map((status?.history ?? []).map((r) => [r.dateKey, r.score]));
  const today = status?.today;
  if (today?.completed) byDay.set(today.dateKey, today.score);
  return Array.from({ length: 7 }, (_, i) => dayKey(addDays(now, i - 6))).map((day) => ({ day, score: byDay.get(day) ?? null, done: byDay.has(day) }));
}

export type RiskReport = { _id: string; isRead?: boolean; sentAt: string; pdfFilename?: string; adminId?: { fullName?: string } | null };
export type RemarkNews = { _id: string; remark: string; isPositive: boolean; createdAt: string; teacherId?: { fullName: string } | null };
const NEW_DAYS = 14;
/** The bell of a student: what is due, then what is new. Made from the same answers the pages use. */
export function studentNews({ tasks, exams, results, remarks, done, reports }: { tasks: Task[]; exams: Exam[]; results: Pick<Result, 'examId'>[]; remarks: RemarkNews[]; done: Work[]; reports: RiskReport[] }, now = new Date()): News[] {
  const age = (d: string) => differenceInCalendarDays(now, new Date(d));
  const ago = (d: string) => (age(d) <= 0 ? 'Today' : age(d) === 1 ? 'Yesterday' : format(new Date(d), 'd MMM'));
  const fresh = (d?: string) => Boolean(d) && age(d!) <= NEW_DAYS;
  const soon = exams.filter((e) => examState(e, results, now) === 'coming' && !e.hideAvailabilityDates && differenceInCalendarDays(new Date(e.startDate), now) <= 7)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return [
    ...tasks.map((t) => ({ id: t.id, title: t.title, note: `${t.kind}, ${t.note}`, when: t.mark.text.replace('Due ', '').replace(/^./, (c) => c.toUpperCase()), group: 'To do', tone: t.mark.tone, picture: PICTURE[t.kind], path: t.path })),
    ...soon.map((e) => ({ id: e._id, title: e.title, note: `Exam, ${plural(e.duration, 'minute')}`, when: format(new Date(e.startDate), 'EEE, d MMM'), group: 'Coming up', tone: 'info' as const, picture: 'calendar' as const, path: `/student-exams?examId=${e._id}` })),
    ...done.filter((w) => fresh(w.handed!.gradedAt)).map((w) => ({ id: `${w._id}-marked`, title: `${w.title} is marked`, note: w.handed!.feedback || 'See your marks', when: ago(w.handed!.gradedAt!), group: 'New for you', tone: 'ok' as const, picture: 'certificate' as const, path: `/student/homework?id=${w._id}` })),
    ...reports.filter((r) => !r.isRead).map((r) => ({ id: r._id, title: 'New performance report', note: `From ${r.adminId?.fullName ?? 'your school'}`, when: ago(r.sentAt), group: 'New for you', tone: 'info' as const, picture: 'chart' as const, path: '/dashboard?tab=feedback' })),
    ...remarks.filter((r) => fresh(r.createdAt)).map((r) => ({ id: r._id, title: `${r.teacherId?.fullName ?? 'Your teacher'} wrote a remark`, note: r.remark, when: ago(r.createdAt), group: 'New for you', tone: r.isPositive ? 'ok' as const : 'warn' as const, picture: 'chat' as const, path: '/student/teachers-report' })),
  ];
}
