import { useMemo } from 'react';
import { completedBySubject } from '@/lib/completed-content';
import type { DailyPlayStatus } from '@/lib/quiz-play-stats';
import { prepareStudentLearningPathSubjects } from '@/lib/learning-path-subjects';
import { useApi, useData, useSend } from '../data/api';
import { useUser } from '../data/session';
import { open } from '../frame/access';
import type { Day, FullResult, Offline } from './progress-rules';
import { isLesson, named, type Content } from '../shared/lesson';
import type { Exam } from '../shared/exam';
import { finishedLessons, homework, nextTasks, quizList, type BankQuiz, type Handed, type LibraryQuiz, type Rank, type RemarkNews, type Result, type RiskReport, type SavedLesson, type StudentSubject, type Work } from './rules';

const NO_CONTENTS: Content[] = [], NO_SUBJECTS: StudentSubject[] = [];
const NONE: LibraryQuiz[] = []; // the same empty list each time, or everything made from it is made again
export type Library = { user: { overallProgress?: number }; quizzes: LibraryQuiz[] };
/** Its place in the memory of the app. */
export const LIBRARY = ['v2', '/api/student/dashboard-bootstrap?lite=1'] as const; // the student and the quizzes
export type Remark = RemarkNews & { subject?: { name: string } | null };

const useBootstrap = () => useApi<Library>(LIBRARY[1], { enabled: useUser().role === 'student' });
/** No answer at all. When only asking again failed, the old answer still stands and stays on the screen. */
const lost = (q: { isError: boolean; data: unknown }) => q.isError && q.data === undefined;

/**
 * Lessons as the server lists them for one place: `learning-path` (all but the IIT videos) or `eduott` (only those).
 * The server cuts every list at 600 before it looks at the class, so a page about one subject or type must ask for just that.
 * Only a school gives homework: an account without a school never sees any.
 */
function useContents({ surface = 'learning-path', subject = '', type = '', on = true }: { surface?: 'learning-path' | 'eduott'; subject?: string; type?: string; on?: boolean } = {}) {
  const user = useUser(), alone = Boolean(user.isIndividualAccount);
  const query = new URLSearchParams({ ...(type && { type }), ...(subject && { subject }), surface });
  const list = useApi<{ data: Content[]; message?: string }>(`/api/student/asli-prep-content?${query}`, { enabled: on && user.role === 'student' });
  const rows = list.data?.data;
  return { contents: useMemo(() => rows && named(alone ? rows.filter(isLesson) : rows), [rows, alone]), message: list.data?.message, failed: lost(list), retry: () => void list.refetch() };
}
/** Library of one subject or type, and the videos of the IIT tracks. */
export const useLessons = (only: { subject?: string; type?: string; on?: boolean }) => useContents(only);
export const useEduOtt = (on = true) => useContents({ surface: 'eduott', type: 'Video', on: open({ feature: 'Edu OTT' }, useUser()) && on });

/** The subjects of a student, IIT subjects too. */
export function useSubjects() {
  const list = useData<StudentSubject[]>('/api/student/subjects', { enabled: useUser().role === 'student' });
  return { subjects: useMemo(() => prepareStudentLearningPathSubjects(list.data ?? NO_SUBJECTS), [list.data]), ready: Boolean(list.data), failed: lost(list), retry: () => void list.refetch() };
}
/** Subjects and lessons. The server has left out what this school did not buy. */
export function useLibrary() {
  const { subjects, ...list } = useSubjects(), { contents, ...lessons } = useContents();
  const isError = list.failed || lessons.failed;
  return { subjects, contents: contents ?? NO_CONTENTS, isPending: !isError && !(list.ready && contents), isError, refetch: () => { list.retry(); lessons.retry(); } };
}
/** The number the teachers read. `known`: the server has said what it is. */
export function useSavedProgress() { const { data } = useBootstrap(); return { saved: data?.user.overallProgress, known: Boolean(data) }; }

/** One lesson, and `all` it stands among: those of its subject (`subject`: the one its address names), or the videos of EduOTT. `undefined` while loading, null when it is gone. */
export function useLesson(id: string | null, subject = '') {
  const own = useContents({ subject, on: Boolean(id) }), here = own.contents?.find((c) => c._id === id);
  const ott = useEduOtt(Boolean(id && own.contents && !here)), canOtt = open({ feature: 'Edu OTT' }, useUser());
  const there = ott.contents?.find((c) => c._id === id);
  const lesson = here ?? there ?? (!id || (own.contents && (!canOtt || ott.contents)) ? null : undefined);
  return { all: (here ? own.contents : ott.contents) ?? NO_CONTENTS, lesson, failed: !lesson && (own.failed || ott.failed), retry: () => { own.retry(); if (ott.failed) ott.retry(); } };
}
/** The videos of an IIT subject are on their own page: how many there are. */
export function useOttCount(subject: string) { return useEduOtt().contents?.filter((c) => c.subject?._id === subject).length ?? 0; }
/** Tick or untick a lesson. The server keeps it, so every device shows the same. */
export const useTick = () => useSend<{ contentId: string; completed: boolean; progress: number }>('POST', '/api/student/content-progress', ['/api/student/learning-progress']);

const NO_LESSONS: SavedLesson[] = [];
/** Which lessons are finished. Until the server has answered, `ready` is false: then no number may be saved. */
export function useFinished() {
  const saved = useData<{ progressRecords: SavedLesson[] }>('/api/student/learning-progress');
  const records = saved.data?.progressRecords ?? NO_LESSONS;
  return { finished: useMemo(() => finishedLessons(records, Object.values(completedBySubject()).flat()), [records]), ready: Boolean(saved.data), failed: lost(saved), retry: () => void saved.refetch() };
}

/** Only a school gives homework: an account without a school has none, whatever the class library holds. */
export function useHomework() {
  const alone = Boolean(useUser().isIndividualAccount);
  const list = useData<Content[]>('/api/student/asli-prep-content?type=Homework', { enabled: !alone });
  const handed = useData<Handed[]>('/api/student/homework-submissions', { enabled: !alone });
  const work = useMemo(() => (alone ? homework([], []) : list.data && handed.data ? homework(list.data, handed.data) : undefined), [alone, list.data, handed.data]);
  return { work, failed: lost(list) || lost(handed), retry: () => { void list.refetch(); void handed.refetch(); } };
}
export const useExams = () => useData<Exam[]>('/api/student/exams');
export const useResults = () => useData<Result[]>('/api/student/exam-results?lite=1'); // without the answers of every exam
export const useFullResults = () => useData<FullResult[]>('/api/student/exam-results'); // with a line for every question
export const useRanks = () => useData<Rank[]>('/api/student/rankings');
export const useOffline = (on: boolean) => useData<{ history: Offline[] }>('/api/student/omr-results', { enabled: on });
export const useWeek = () => useData<{ days: Day[]; streak: number }>('/api/student/weekly-activity');
export const useRemarks = () => useData<Remark[]>('/api/student/remarks');
export const useReports = () => useData<RiskReport[]>('/api/student/risk-analysis-reports');
export function useQuizzes() {
  const on = open({ feature: 'Quiz' }, useUser());
  const list = useBootstrap(), library = list.data?.quizzes ?? NONE;
  const bank = useData<BankQuiz[]>('/api/student/iq-rank-quizzes');
  return { quizzes: useMemo(() => (on ? quizList(bank.data ?? [], library) : []), [on, bank.data, library]), loading: list.isPending || bank.isPending, failed: lost(list) || lost(bank), retry: () => { void list.refetch(); void bank.refetch(); } };
}
export const useDailyQuiz = () => useData<DailyPlayStatus>('/api/student/daily-quiz-status');

const NO_EXAMS: Exam[] = [];
const NO_RESULTS: Result[] = [];
const NO_WORK: Work[] = [];
/** Homework, exams and the daily quiz in the order to do them. Home, the calendar and the bell read the same list. What the school has switched off is not in it. */
export function useNextTasks() {
  const { work, failed: noWork, retry: workAgain } = useHomework();
  const exams = useExams(), results = useResults(), day = useDailyQuiz();
  const { quizzes, ...quiz } = useQuizzes();
  const todo = work?.open ?? NO_WORK, daily = day.data;
  const given = { exams: (open({ feature: 'Exams' }, useUser()) && exams.data) || NO_EXAMS, results: results.data ?? NO_RESULTS };
  const asked = [exams, results, day];
  const loading = asked.some((q) => q.isPending) || quiz.loading || (!work && !noWork);
  const failed = asked.some(lost) || quiz.failed || noWork;
  // No list until every answer is there: a finished exam must not show as open for a moment
  const tasks = useMemo(() => (loading ? [] : nextTasks({ open: todo, exams: given.exams, results: given.results, quizzes, dailyDone: Boolean(daily?.today?.completed || daily?.lockedUntilTomorrow) })), [loading, todo, given.exams, given.results, quizzes, daily]);
  const retry = () => { asked.forEach((q) => void q.refetch()); quiz.retry(); workAgain(); };
  return { tasks, ...given, work, quizzes, daily, loading, failed, retry };
}
