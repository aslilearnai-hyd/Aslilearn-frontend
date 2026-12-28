import type { Question } from './question.ts';

/** A question of a quiz that a teacher or school gave to a class. */
export type ClassQuestion = {
  _id?: string; question: string; type?: string; options?: string[]; correctAnswer?: unknown; explanation?: string; points?: number;
};

const text = (s: unknown) => String(s ?? '').trim();
const TRUTH = ['True', 'False'];
export function fromClass(q: ClassQuestion, i: number): Question {
  const twoWay = q.type === 'true-false', options = q.options?.filter((o) => text(o)) ?? [];
  return {
    _id: q._id ?? `q${i}`, questionText: text(q.question), questionType: twoWay || options.length ? 'mcq' : 'text',
    options: options.length ? options : twoWay ? TRUTH : [], marks: Number(q.points) > 0 ? Number(q.points) : 1,
    correctAnswer: twoWay ? TRUTH[/^(true|1|yes)$/i.test(text(q.correctAnswer)) ? 0 : 1] : text(q.correctAnswer), explanation: q.explanation,
  };
}
