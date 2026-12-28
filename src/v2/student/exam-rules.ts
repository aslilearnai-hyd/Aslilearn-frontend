import type { ExamDraftLocal } from '../../lib/exam-attempt-draft.ts';
import { dedupeStudentExamResults } from '../../lib/dedupe-exam-results.ts';
import { plural } from '../lib/text.ts';
import { subjectName, type Exam } from '../shared/exam.ts';
import type { Answers, Question } from '../shared/question.ts';
import { examState, type Rank, type Result } from './rules.ts';

/** 9:05, 1:09:05 */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds)), h = Math.floor(s / 3600), two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
export const paperSeconds = (e: Pick<Exam, 'duration'>) => Math.max(60, Math.round((Number(e.duration) > 0 ? Number(e.duration) : 30) * 60));
/** The computer slept, or the browser stood still, when a second takes this long: the clock stood too, as it does when the page is closed. */
const ASLEEP = 90;
export const passed = (seconds: number) => (seconds > ASLEEP ? 1 : seconds);

/** Names of the parts of a paper with the place of their first question. A paper without parts has none. */
export function parts(questions: Pick<Question, 'sectionHeading' | 'subject'>[]): { name: string; from: number; to: number }[] {
  const list: { name: string; from: number; to: number }[] = [];
  questions.forEach((q, i) => {
    const name = q.sectionHeading?.trim() || subjectName(q.subject);
    if (list.at(-1)?.name === name) list.at(-1)!.to = i; else list.push({ name, from: i, to: i });
  });
  return list.length > 1 ? list : [];
}

/**
 * `base`: the server's own time of the draft these answers were written on. `unsaved`: the server does not have all of it. `before`: results of this exam from before this try.
 * `sent`: prints of what was sent without ever hearing back.
 */
export type Draft = ExamDraftLocal & { answers: Answers; resumesRemaining?: number; base?: string | null; unsaved?: boolean; before?: string[]; sent?: string[] };
export const printOf = (d: Pick<Draft, 'remainingSeconds' | 'currentQuestionIndex' | 'answers'>) => [d.remainingSeconds, d.currentQuestionIndex, Object.keys(d.answers).length].join();
/**
 * Where to go on. This device's copy counts when it has something the server never got, and the server still stands where this device left it.
 * Clocks are not asked: the clock of a phone may be wrong. A copy from a try that is handed in is never used.
 */
export function resumeFrom(server: Draft | null, local: Draft | null, results: Pick<Result, '_id' | 'examId'>[]): Draft | null {
  const mine = local && results.every((r) => r.examId !== local.examId || local.before?.includes(r._id)) ? local : null;
  if (!server || !mine) return server ?? mine;
  return mine.unsaved && (mine.base === server.lastSavedAt || mine.sent?.includes(printOf(server))) ? mine : server;
}

/** One exam with every try, the newest first. */
export type Taken = { examId: string; title: string; tries: Result[]; rank?: Rank; again: boolean; /** Tries that are left. */ left: number };
export type ExamLists = { open: Exam[]; coming: Exam[]; missed: Exam[]; done: Taken[] };
/** Individual accounts get exams made for "B2C" customers. That word is for the office. */
export const examTitle = (title: string) => title.replace(/\bB2C\b\s*/gi, '').replace(/\s{2,}/g, ' ').trim();
/** Named at the exam or at one of its questions. */
const subjects = (e: Exam) => [...new Set([...(e.subjects?.length ? e.subjects : [e.subject]), ...(e.questions ?? []).map((q) => q.subject)].map(subjectName).filter(Boolean))];
export const examNote = (e: Exam) => [subjects(e).join(', '), plural(e.totalQuestions, 'question'), `${e.duration} min`].filter(Boolean).join(', ');

export function examLists(exams: Exam[], given: Result[], ranks: Rank[] = [], now = new Date()): ExamLists {
  const results: Result[] = dedupeStudentExamResults(given, (r) => r.examId), rank = new Map(ranks.map((r) => [r.resultId, r]));
  const state = (e: Exam) => examState(e, results, now), last = (e: Exam) => (e.b2cPastPractice || e.hideAvailabilityDates ? '9' : e.endDate);
  const tries = new Map<string, Result[]>();
  for (const r of results) tries.set(r.examId, [...(tries.get(r.examId) ?? []), r]);
  const open = exams.filter((e) => state(e) === 'open');
  return {
    // a started one first, then the one that closes first
    open: [...open].sort((a, b) => Number(Boolean(b.hasInProgressDraft)) - Number(Boolean(a.hasInProgressDraft)) || last(a).localeCompare(last(b))),
    coming: exams.filter((e) => state(e) === 'coming').sort((a, b) => a.startDate.localeCompare(b.startDate)),
    missed: exams.filter((e) => state(e) === 'over' && !tries.has(e._id)).sort((a, b) => b.endDate.localeCompare(a.endDate)),
    done: [...tries].map(([examId, list]) => ({ examId, title: examTitle(list[0].examTitle), tries: list, rank: list.map((r) => rank.get(r._id)).find(Boolean), again: open.some((e) => e._id === examId), left: Math.max(0, (exams.find((e) => e._id === examId)?.maxAttempts ?? 1) - list.length) })),
  };
}
/** Exams of one subject. */
export const ofSubject = (e: Exam, subject: string) => !subject || subjects(e).includes(subject);
export const examSubjects = (exams: Exam[]) => [...new Set(exams.flatMap(subjects))].sort().map((value) => ({ value, label: value }));

const middle = (list: number[]) => Math.round(list.reduce((n, x) => n + x, 0) / list.length);
/** Every exam counts once, with its best try, as in the ranking of the server. */
export function standing(done: Taken[]): { exams: number; percent: number; percentile: number | null } | null {
  if (!done.length) return null;
  const places = done.flatMap((d) => (d.rank ? [d.rank.percentile] : []));
  return { exams: done.length, percent: middle(done.map((d) => Math.max(...d.tries.map((t) => t.percentage)))), percentile: places.length ? middle(places) : null };
}
