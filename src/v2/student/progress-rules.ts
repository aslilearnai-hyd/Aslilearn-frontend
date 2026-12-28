import type { Analytic } from './paper.ts';
import { subjectName } from '../shared/exam.ts';
import { subjectOf } from '../shared/lesson.ts';
import type { Result, StudentSubject } from './rules.ts';

export type FullResult = Result & { wrongAnswers?: number; questionAnalytics?: Analytic[] };

/** `few`: too few questions to say anything. */
export type Level = 'strong' | 'again' | 'help' | 'few';
export type Chapter = { name: string; right: number; all: number; percent: number; level: Level };
export type SubjectChapters = { id?: string; name: string; list: Chapter[] };
const ENOUGH = 3, ORDER: Level[] = ['help', 'again', 'strong', 'few'];
const levelOf = (percent: number, all: number): Level => (all < ENOUGH ? 'few' : percent >= 70 ? 'strong' : percent >= 40 ? 'again' : 'help');

/** What a student knows, from every exam question: of a question that came twice, the last answer counts. */
export function chapters(results: FullResult[], subjects: StudentSubject[]): SubjectChapters[] {
  const seen = new Set<string>(), list = new Map<string, { id?: string; name: string; chapters: Map<string, { right: number; all: number }> }>();
  for (const r of [...results].sort((a, b) => b.completedAt.localeCompare(a.completedAt)))
    for (const a of r.questionAnalytics ?? []) {
      const name = a.chapter?.trim() ?? '';
      if (seen.has(a.questionId) || !name || /^general$/i.test(name)) continue; // 'General' is the word of the server for no chapter
      seen.add(a.questionId);
      const own = subjectOf(a.subject ?? '', subjects), key = own?._id ?? subjectName(a.subject);
      const s = list.get(key) ?? { id: own?._id, name: own?.name ?? key, chapters: new Map() }, c = s.chapters.get(name) ?? { right: 0, all: 0 };
      c.all += 1; if (a.status === 'correct') c.right += 1;
      s.chapters.set(name, c); list.set(key, s);
    }
  return [...list.values()].map(({ id, name, chapters: got }) => ({
    id, name, list: [...got].map(([chapter, { right, all }]) => { const percent = Math.round((right / all) * 100); return { name: chapter, right, all, percent, level: levelOf(percent, all) }; })
      .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || a.percent - b.percent),
  })).sort((a, b) => a.name.localeCompare(b.name));
}

type Part = { r?: number; w?: number; l?: number; marks?: number };
/** One answer sheet that the school scanned. */
export type Offline = { _id: string; percentage: number; totalMarks: number; correct?: number; wrong?: number; left?: number; finalRank?: number | null; testRank?: number | null; testTitle?: string; testDate?: string | null; testNo?: string; physics?: Part; chemistry?: Part; maths?: Part; biology?: Part };
const PARTS = [['physics', 'Physics'], ['chemistry', 'Chemistry'], ['maths', 'Mathematics'], ['biology', 'Biology']] as const;
export function offline(sheet: Offline, before?: Offline) {
  const subjects = PARTS.flatMap(([key, name]) => {
    const { r = 0, w = 0, l = 0, marks = 0 } = sheet[key] ?? {}, all = r + w + l;
    return all ? [{ name, right: r, wrong: w, left: l, all, marks, percent: Math.round((r / all) * 100) }] : [];
  });
  return { subjects, percent: Math.min(100, Math.max(0, sheet.percentage || 0)), rank: sheet.finalRank ?? sheet.testRank ?? null, change: before && Math.round((sheet.percentage - before.percentage) * 10) / 10 };
}

export type Day = { date: string; day: string; minutes: number; isToday?: boolean; isFuture?: boolean };
/** Monday to Sunday. `minutes` null: that day is still to come. `share`: of the longest day. */
export function week(days: Day[], here: number) {
  const list = days.map((d) => ({ ...d, minutes: d.isFuture ? null : d.isToday ? Math.max(d.minutes, Math.round(here)) : d.minutes })), most = Math.max(1, ...list.map((d) => d.minutes ?? 0));
  return list.map((d) => ({ ...d, share: Math.round(((d.minutes ?? 0) / most) * 100) }));
}

/** Exam questions with an answer, and how many of them were right. */
export function answered(results: Pick<FullResult, 'correctAnswers' | 'wrongAnswers'>[]) {
  const right = results.reduce((n, r) => n + (r.correctAnswers ?? 0), 0), all = right + results.reduce((n, r) => n + (r.wrongAnswers ?? 0), 0);
  return { all, percent: all ? Math.round((right / all) * 100) : null };
}

export function badges({ exams, quizzes, days, strong }: { exams: number; quizzes: number; days: number; strong: number }) {
  const rows: [string, number, number][] = [['First exam', exams, 1], ['First quiz', quizzes, 1], ['3 days in a row', days, 3], ['7 days in a row', days, 7], ['3 strong chapters', strong, 3], ['10 exams', exams, 10]];
  return rows.map(([title, have, need]) => ({ title, earned: have >= need, note: have >= need ? 'Earned' : `${have} of ${need} so far` }));
}
