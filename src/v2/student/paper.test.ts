import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Question } from '../shared/question.ts';
import { byDifficulty, FILTERS, grade, highlights, marksOf, paces, paperLines, sides, weakChapters, type Analytic, type Review } from './paper.ts';

const q = (id: string, more: Partial<Question> = {}): Question => ({ _id: id, questionText: id, questionType: 'mcq', options: [{ _id: `${id}a`, text: 'A1' }, { _id: `${id}b`, text: 'B1' }], correctAnswer: 'A1', marks: 4, negativeMarks: 1, subject: 'science', chapter: 'Friction', difficulty: 'easy', ...more });
const line = (questionId: string, status: Analytic['status'], timeTaken = 20, idealTime = 30): Analytic => ({ questionId, status, timeTaken, idealTime });
const review = (questions: Question[], answers: Record<string, unknown>, questionAnalytics?: Analytic[]): Review => ({ questions, result: { _id: 'r', examId: 'x', examTitle: 'x', totalQuestions: questions.length, correctAnswers: 0, wrongAnswers: 0, unattempted: 0, totalMarks: 0, obtainedMarks: 0, percentage: 0, timeTaken: 0, completedAt: '', answers, questionAnalytics } });

test('the server says what is right; without its lines the answers are compared', () => {
  const list = [q('1'), q('2'), q('3'), q('4', { questionType: 'integer', correctAnswer: '12' }), q('5', { questionType: 'multiple', correctAnswer: ['A1', 'B1'] })];
  assert.deepEqual(paperLines(review(list, { 1: 'A1', 2: 'B1', 4: '12.0', 5: ['B1', 'A1'] })).map((l) => l.status), ['right', 'wrong', 'left', 'right', 'right']);
  assert.deepEqual(paperLines(review([q('1')], { 1: 'B1' }, [line('1', 'correct')])).map((l) => l.status), ['right']);
});
const lines = paperLines(review([q('1'), q('2', { chapter: 'Sound', difficulty: 'highly_difficult' }), q('3', { chapter: 'Sound', difficulty: 'moderate' }), q('4', { difficulty: 'moderate' })], {}, [line('1', 'correct', 10), line('2', 'wrong', 200, 120), line('3', 'wrong', 5, 60), line('4', 'not_answered', 0)]));

test('marks: earned, cut, still to win', () => assert.deepEqual(marksOf(lines), { earned: 4, cut: 2, open: 14 }));
test('weakest chapter first, easy before hard', () => {
  assert.deepEqual(weakChapters(lines).map((s) => [s.name, s.percent]), [['Sound', 0], ['Friction', 50]]);
  assert.deepEqual(byDifficulty(lines).map((s) => s.name), ['Easy', 'Medium', 'Very hard']);
});
test('time and result', () => {
  assert.deepEqual(paces(lines).map((p) => p.n), [1, 0, 1, 1]);
  assert.deepEqual(FILTERS.map((f) => lines.filter(f.is).length), [4, 2, 1, 1, 1, 1, 1]);
});
test('sides: only what the paper can tell', () => {
  assert.deepEqual(sides(lines).map((s) => s.percent), [33, 75, 67, 100, 0]);
  assert.ok(!sides(paperLines(review([q('1')], { 1: 'A1' }))).some((s) => s.name === 'Speed'));
});
test('highlights are true or not there', () => {
  assert.deepEqual(highlights(lines, 25, 30).map((h) => h.title), ['Quick and right']);
  assert.deepEqual(highlights(lines.slice(0, 1), 25, 20).map((h) => h.title), ['Better than last time', 'Nothing left out', 'Quick and right']);
});
test('grades', () => assert.deepEqual([95, 80, 65, 40, 39.9].map(grade), ['A+', 'A', 'B', 'C', 'D']));
