import type { ClassQuestion } from '../shared/class-quiz.ts';
import { fromClass } from '../shared/class-quiz.ts';
import type { Answer as Made } from '../shared/answer-parts.ts';
import { tell, type Told } from '../shared/exam-review.ts';
import { isGiven, judge, same, type Answer } from '../shared/question.ts';
import type { Pupil } from './rules.ts';

export type Quiz = {
  _id: string; title: string; description?: string; questions: ClassQuestion[]; subjectIds: string[]; duration: number; createdAt: string;
  driveLink?: string; isDriveQuiz?: boolean; assignedClasses: string[];
    attempts: { user: string; score: number | null; answers?: unknown; completedAt: string }[];
};
type Try = Quiz['attempts'][number];
/** The server keeps only the last try of a student. `pupil` without one: the quiz still waits for them. */
export type QuizLine = { pupil: Pupil; last?: Try };

export const worth = (q: Quiz) => q.questions.reduce((sum, x, i) => sum + fromClass(x, i).marks, 0);
/** Everybody who can do it now, and who did it before their class lost it. */
export const quizLines = (q: Quiz, pupils: Pupil[]): QuizLine[] => pupils
  .map((pupil) => ({ pupil, last: q.attempts.find((a) => a.user === pupil._id) }))
  .filter(({ pupil, last }) => last || (pupil.isActive !== false && q.assignedClasses.includes(pupil.assignedClass?._id ?? '')))
  .sort((a, b) => Number(!a.last) - Number(!b.last)); // who did it comes first

/** Each question with who was right. The answers are kept by the place of the question. */
export function quizTold(quiz: Quiz, lines: QuizLine[]): Told[] {
  const done = lines.flatMap(({ pupil, last }) => (last && Array.isArray(last.answers) && last.answers.length
    ? [{ name: pupil.fullName, answers: last.answers as unknown[] }] : []));
  return quiz.questions.map((x, i) => {
    const q = fromClass(x, i);
    return tell(i + 1, q, done.map(({ name, answers }) => {
      const answer = answers[i] === null || answers[i] === undefined ? undefined : (String(answers[i]) as Answer);
      return { name, answer, status: isGiven(answer) ? judge(q, answer) : 'left' };
    }));
  });
}

/** `id` only for the screen: what was typed stays with its question when another one goes. */
export type NewQuestion = { id: string; text: string; options: { text: string; right: boolean }[]; why: string };
export type NewQuiz = { title: string; subject: string; minutes: string; classes: string[]; questions: NewQuestion[] };
const newId = () => Math.random().toString(36).slice(2);
export const emptyQuestion = (): NewQuestion => ({ id: newId(), text: '', options: [1, 2, 3, 4].map(() => ({ text: '', right: false })), why: '' });
const filled = (q: NewQuestion) => q.options.filter((o) => o.text.trim());

/** The questions of a worksheet that fit into a quiz: options to choose from, and one of them right. */
export const fromMade = (made: Made): NewQuestion[] => made.parts.flatMap((p) => (p.kind === 'asks' ? p.asks : []))
  .filter((a) => !a.image && a.options.length > 1 && a.options.filter((o) => o.right).length === 1)
  .map((a) => ({ id: newId(), text: a.text, options: a.options.map((o) => ({ text: o.text.replace(/^[A-D]\)\s*/, ''), right: o.right })), why: a.why }));

export type Wrong = Partial<Record<'title' | 'subject' | 'minutes', string>> & { at: Record<number, { text?: string; options?: string }> };
export function wrongInQuiz(f: NewQuiz): Wrong {
  const at: Wrong['at'] = {};
  f.questions.forEach((q, i) => {
    const options = filled(q), words = options.map((o) => same(o.text));
    const text = q.text.trim() ? '' : 'Write the question.';
    const wrong = options.length < 2 ? 'Write at least two answers.' : new Set(words).size < words.length ? 'Two answers are the same.'
      : options.some((o) => o.right) ? '' : 'Mark the right answer.';
    if (text || wrong) at[i] = { ...(text && { text }), ...(wrong && { options: wrong }) };
  });
  const minutes = Number(f.minutes);
  return {
    ...(!f.title.trim() && { title: 'Write the name of the quiz.' }), ...(!f.subject && { subject: 'Choose the subject.' }),
    ...(!(Number.isInteger(minutes) && minutes >= 1 && minutes <= 180) && { minutes: 'From 1 to 180 minutes.' }),
    at,
  };
}
/** The right answer goes as its words: the server compares them with what a student chose. */
export const quizBody = (f: NewQuiz) => ({
  title: f.title.trim(), subject: f.subject, duration: Number(f.minutes), assignedClasses: f.classes,
  questions: f.questions.map((q) => ({
    question: q.text.trim(), type: 'multiple-choice', options: filled(q).map((o) => o.text.trim()), correctAnswer: q.options.find((o) => o.right)!.text.trim(),
    explanation: q.why.trim(), points: 1,
  })),
});
