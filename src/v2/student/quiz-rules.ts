import type { Answers, Question } from '../shared/question.ts';

/** A question of the quiz bank. After a daily quiz the server adds what the student chose. */
export type BankQuestion = { _id: string; questionText?: string; options?: { text?: string; isCorrect?: boolean }[]; correctAnswer?: string; explanation?: string; difficulty?: string; userAnswer?: string | null };

const text = (s: unknown) => String(s ?? '').trim();
/** Two ways to say what is right: the words, or a tick at an option. The words win when they name an option. */
export function fromBank(q: BankQuestion): Question {
  const options = (q.options ?? []).map((o) => ({ text: text(o.text) })), said = text(q.correctAnswer);
  const right = options.some((o) => o.text === said) ? said : text(q.options?.find((o) => o.isCorrect)?.text) || said;
  return { _id: q._id, questionText: text(q.questionText), questionType: 'mcq', options, marks: 1, correctAnswer: right, explanation: q.explanation, difficulty: q.difficulty };
}
/** The server marks a class quiz by the place of each answer. An empty place is an open question. */
export const inPlace = (questions: Question[], answers: Answers) => questions.map((q) => answers[q._id] ?? null);

export type DailyReview = { dateKey: string; score: number | null; correctCount: number; incorrectCount: number; unattempted: number; totalQuestions: number; questions: BankQuestion[] };
export const chosenThen = (questions: BankQuestion[]): Answers => Object.fromEntries(questions.flatMap((q) => (q.userAnswer ? [[q._id, q.userAnswer]] : [])));
