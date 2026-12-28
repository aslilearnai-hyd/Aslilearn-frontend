import { judge, KINDS, type Answer, type Question, type Status } from '../shared/question.ts';
import { subjectName } from '../shared/exam.ts';
import type { SolvedLine } from '../shared/exam-review.ts';
import type { Tone } from '../lib/dates.ts';
import { plural } from '../lib/text.ts';

export type Analytic = { questionId: string; chapter?: string; subject?: string; difficulty?: string; conceptType?: string; timeTaken?: number; idealTime?: number; status?: 'correct' | 'wrong' | 'not_answered' };
export type Attempt = {
  _id: string; examId: string; examTitle: string; attemptNumber?: number; totalQuestions: number; correctAnswers: number; wrongAnswers: number; unattempted: number; totalMarks: number; obtainedMarks: number;
  percentage: number; timeTaken: number; completedAt: string; answers?: Record<string, unknown>; questionAnalytics?: Analytic[];
};
export type Review = { result: Attempt; questions: Question[] };

/** One question of a finished paper. `time` 0: not measured. */
export type Line = SolvedLine & { ideal: number; subject: string };
const STATUS: Record<string, Status> = { correct: 'right', wrong: 'wrong', not_answered: 'left' };

export function paperLines({ result, questions }: Review): Line[] {
  const kept = new Map((result.questionAnalytics ?? []).map((a) => [String(a.questionId), a]));
  // old papers saved their answers by the place of the question
  const byId = questions.some((q) => result.answers?.[q._id] !== undefined);
  const answer = (q: Question, i: number) => (byId ? [q._id] : [`q-${i}`, String(i), String(i + 1)]).map((key) => result.answers?.[key]).find((a) => a !== undefined && a !== null && a !== '') as Answer | undefined;
  return questions.map((q, i) => {
    const a = kept.get(q._id), yours = answer(q, i);
    return {
      n: i + 1, q, yours, status: STATUS[a?.status ?? ''] ?? judge(q, yours), time: a?.timeTaken ?? 0, ideal: a?.idealTime || 60,
      chapter: (a?.chapter || q.chapter || '').trim(), subject: subjectName(q.subject || a?.subject),
    };
  });
}

export type Sum = { name: string; subject: string; right: number; wrong: number; left: number; all: number; time: number; percent: number };
/** The questions counted in groups: per chapter, per difficulty and so on. Groups without a name are left out. */
export function sums(lines: Line[], by: (l: Line) => string): Sum[] {
  const list = new Map<string, Sum>();
  for (const l of lines) {
    const name = by(l);
    if (!name) continue;
    const s = list.get(name) ?? { name, subject: l.subject, right: 0, wrong: 0, left: 0, all: 0, time: 0, percent: 0 };
    s[l.status] += 1; s.all += 1; s.time += l.time; s.percent = Math.round((s.right / s.all) * 100);
    list.set(name, s);
  }
  return [...list.values()];
}
const DIFFICULTY = [['easy', 'Easy'], ['moderate', 'Medium'], ['difficult', 'Hard'], ['highly_difficult', 'Very hard']];
export const byChapter = (lines: Line[]) => sums(lines, (l) => l.chapter).sort((a, b) => a.percent - b.percent || b.wrong - a.wrong);
export const bySubject = (lines: Line[]) => sums(lines, (l) => l.subject);
export const byDifficulty = (lines: Line[]) => { const got = sums(lines, (l) => l.q.difficulty ?? ''); return DIFFICULTY.flatMap(([key, name]) => got.filter((s) => s.name === key).map((s) => ({ ...s, name }))); };
export const byKind = (lines: Line[]) => sums(lines, (l) => KINDS[l.q.questionType]?.name ?? '');
export const byIdea = (lines: Line[]) => sums(lines, (l) => (l.q.conceptType === 'Application' ? 'Using an idea' : l.q.conceptType === 'Concept' ? 'Knowing an idea' : ''));
export const WEAK = 70;
/** Chapters to look at first: something wrong or left out, the weakest first. */
export const weakChapters = (lines: Line[]) => byChapter(lines).filter((s) => s.percent < WEAK);
export const toneOf = (percent: number): Tone => (percent >= WEAK ? 'ok' : percent >= 40 ? 'warn' : 'bad');

const GRADES: [number, string][] = [[90, 'A+'], [80, 'A'], [70, 'B+'], [60, 'B'], [50, 'C+'], [40, 'C']];
export const grade = (percent: number) => GRADES.find(([from]) => percent >= from)?.[1] ?? 'D';

/** Marks earned, cut for wrong answers and what is left. `open`: marks of the wrong and left out questions, and what was cut. */
export function marksOf(lines: Line[]) {
  const sum = (list: Line[], of: (l: Line) => number) => list.reduce((n, l) => n + of(l), 0), marks = (l: Line) => Number(l.q.marks) || 0;
  const earned = sum(lines.filter((l) => l.status === 'right'), marks), cut = sum(lines.filter((l) => l.status === 'wrong'), (l) => Number(l.q.negativeMarks) || 0);
  return { earned, cut, open: sum(lines, marks) - earned + cut };
}

export const isTimed = (lines: Line[]) => lines.some((l) => l.time > 0);
/** Less than a third of the time this question should take is too quick to have read it well. */
const QUICK = 1 / 3;
export const isSlow = (l: Line) => l.time > l.ideal;
export const isQuick = (l: Line) => l.time > 0 && l.time < l.ideal * QUICK;
export const FILTERS: { value: string; label: string; is: (l: Line) => boolean }[] = [
  { value: '', label: 'All questions', is: () => true }, { value: 'wrong', label: 'Wrong', is: (l) => l.status === 'wrong' }, { value: 'left', label: 'Left out', is: (l) => l.status === 'left' }, { value: 'right', label: 'Right', is: (l) => l.status === 'right' },
  { value: 'quick', label: 'Quick and wrong', is: (l) => l.status === 'wrong' && isQuick(l) }, { value: 'slow', label: 'Long time and still wrong', is: (l) => l.status === 'wrong' && isSlow(l) },
  { value: 'hard', label: 'Hard ones to try again', is: (l) => l.status !== 'right' && /difficult/.test(l.q.difficulty ?? '') },
];
/** Answered questions by time and result. */
export function paces(lines: Line[]): { filter: string; title: string; note: string; n: number; tone: Tone }[] {
  const n = (is: (l: Line) => boolean) => lines.filter((l) => l.time > 0 && is(l)).length;
  return [
    { filter: 'right', title: 'Right, in good time', note: 'You know these well.', n: n((l) => l.status === 'right' && !isSlow(l)), tone: 'ok' },
    { filter: 'right', title: 'Right, but it took long', note: 'You can do it. Practise to get faster.', n: n((l) => l.status === 'right' && isSlow(l)), tone: 'info' },
    { filter: 'quick', title: 'Wrong and very quick', note: 'Read the question again before you choose.', n: n((l) => l.status === 'wrong' && isQuick(l)), tone: 'warn' },
    { filter: 'slow', title: 'Wrong after a long time', note: 'The idea is not clear yet. Read the chapter again.', n: n((l) => l.status === 'wrong' && isSlow(l)), tone: 'bad' },
  ];
}

export type Bar = { name: string; note: string; percent: number };
/** Five sides of one paper. A side nobody can know from it, such as speed without times, is left out. */
export function sides(lines: Line[]): Bar[] {
  const done = lines.filter((l) => l.status !== 'left'), share = (list: Line[], is: (l: Line) => boolean) => Math.round((list.filter(is).length / list.length) * 100), right = (l: Line) => l.status === 'right';
  const rows: [string, string, Line[], (l: Line) => boolean][] = [
    ['Care', 'right among the answered', done, right], ['Courage', 'answered of all questions', lines, (l) => l.status !== 'left'],
    ['Speed', 'answered in the time a question should take', done.filter((l) => l.time > 0), (l) => !isSlow(l)],
    ['Easy marks', 'right among the easy questions', lines.filter((l) => l.q.difficulty === 'easy'), right], ['Hard questions', 'right among the hard ones', lines.filter((l) => /difficult/.test(l.q.difficulty ?? '')), right],
  ];
  return rows.filter(([, , list]) => list.length).map(([name, note, list, is]) => ({ name, note, percent: share(list, is) }));
}

/** Good things that are true for this paper. */
export function highlights(lines: Line[], percent: number, before?: number): { title: string; note: string }[] {
  const left = lines.filter((l) => l.status === 'left').length, full = byChapter(lines).filter((s) => s.percent === 100 && s.all > 1), quick = lines.filter((l) => l.status === 'right' && l.time > 0 && l.time <= l.ideal / 2).length;
  const hard = lines.filter((l) => l.status === 'right' && /difficult/.test(l.q.difficulty ?? '')).length;
  return [
    before !== undefined && percent > before && { title: 'Better than last time', note: `${Math.round(percent)}% now, ${Math.round(before)}% the time before.` },
    !left && { title: 'Nothing left out', note: `You answered all ${lines.length} questions.` },
    full.length > 0 && { title: 'Every question right', note: full.map((s) => s.name).join(', ') },
    quick > 0 && { title: 'Quick and right', note: `${plural(quick, 'question')} in half the time or less.` },
    hard > 0 && { title: 'Strong on hard questions', note: `${plural(hard, 'hard question')} right.` },
  ].filter((h): h is { title: string; note: string } => Boolean(h));
}

/** Why marks were lost in this paper, and what helps against it. */
export function losses(lines: Line[]): { title: string; note: string; help: string }[] {
  const wrong = lines.filter((l) => l.status === 'wrong'), n = (is: (l: Line) => boolean) => wrong.filter(is).length;
  const [weak] = weakChapters(lines), { cut } = marksOf(lines), left = lines.filter((l) => l.status === 'left').length, quick = n(isQuick), slow = n(isSlow);
  const rows = [
    weak && { title: weak.name, note: `Only ${weak.right} of ${weak.all} right in this chapter.`, help: `Read “${weak.name}” again, then do its questions once more.` },
    cut > 0 && { title: 'Marks cut', note: `${plural(wrong.length, 'wrong answer')} took ${plural(cut, 'mark')} away.`, help: 'Leave a question out when you can only guess: a wrong answer costs marks here.' },
    left > 0 && { title: 'Questions left out', note: `${plural(left, 'question')} without an answer.`, help: 'Do the questions you know first, then come back to the others.' },
    quick > 0 && { title: 'Answered too quickly', note: `${plural(quick, 'wrong answer')} given in a very short time.`, help: 'Read the question and every option to the end before you choose.' },
    slow > 0 && { title: 'Too long on one question', note: `${plural(slow, 'question')} took a long time and still went wrong.`, help: 'Mark a question that takes too long, go on, and come back at the end.' },
  ];
  return rows.filter((r): r is Exclude<typeof r, false | undefined> => Boolean(r));
}
