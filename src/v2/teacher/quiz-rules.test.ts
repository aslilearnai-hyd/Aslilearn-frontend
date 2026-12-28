import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer, asks } from '../shared/answer-parts.ts';
import { emptyQuestion, fromMade, quizBody, quizLines, quizTold, worth, wrongInQuiz, type NewQuiz, type Quiz } from './quiz-rules.ts';
import type { Pupil } from './rules.ts';

const pupil = (id: string, cls: string, more: Partial<Pupil> = {}): Pupil => ({ _id: id, fullName: id, email: '', assignedClass: { _id: cls, classNumber: '8' }, ...more });
const quiz = (more: Partial<Quiz> = {}): Quiz => ({
  _id: 'z', title: 'Friction', subjectIds: ['s'], duration: 10, createdAt: '2026-12-20', assignedClasses: ['8A'], attempts: [],
  questions: [
    { question: 'Which is rough?', options: ['Ice', 'Sand'], correctAnswer: 'Sand', points: 2 }, { question: 'Friction helps us walk.', type: 'true-false', options: [], correctAnswer: true },
  ], ...more,
});
const good = (): NewQuiz => ({
  title: ' Quick quiz ', subject: 's', minutes: '10', classes: ['8A'],
  questions: [{ text: ' Which is rough? ', options: [{ text: 'Ice', right: false }, { text: ' Sand ', right: true }, { text: '  ', right: false }], why: '' }],
});

test('waiting are the students of the classes that have the quiz; a done one stays after it was taken back', () => {
  const tried = { user: 'b', score: 1, answers: ['Ice', 'True'], completedAt: '2026-12-21' };
  const lines = quizLines(quiz({ attempts: [tried] }), [pupil('a', '8A'), pupil('b', '8B'), pupil('c', '8B'), pupil('d', '8A', { isActive: false })]);
  assert.deepEqual(lines.map((l) => [l.pupil._id, Boolean(l.last)]), [['b', true], ['a', false]]); assert.equal(worth(quiz()), 3);
});
test('who was right in each question; a try without saved answers does not count', () => {
  const at = '2026-12-21', q = quiz({ attempts: [
    { user: 'a', score: 3, answers: ['Sand', 'True'], completedAt: at }, { user: 'b', score: 0, answers: ['Ice', null], completedAt: at }, { user: 'c', score: 2, answers: [], completedAt: at }] });
  const told = quizTold(q, quizLines(q, ['a', 'b', 'c'].map((id) => pupil(id, '8A'))));
  assert.deepEqual([told[0].right, told[0].wrong, told[1].right, told[1].left], [['a'], ['b'], ['a'], ['b']]);
});
test('a quiz is sent clean, with the right answer word for word', () => {
  assert.deepEqual(wrongInQuiz(good()), { at: {} });
  assert.deepEqual(quizBody(good()).questions[0], { question: 'Which is rough?', type: 'multiple-choice', options: ['Ice', 'Sand'], correctAnswer: 'Sand', explanation: '', points: 1 });
});
test('what is missing or wrong is named', () => {
  const w = wrongInQuiz({ ...good(), title: '', minutes: '0', questions: [emptyQuestion()] });
  assert.ok(w.title && w.minutes && w.at[0].text && w.at[0].options);
  const [q] = good().questions, options = (list: [string, boolean][]) => wrongInQuiz({ ...good(), questions: [{ ...q, options: list.map(([text, right]) => ({ text, right })) }] }).at[0]?.options;
  assert.match(options([['Ice', true], ['ice ', false]])!, /same/); assert.match(options([['Ice', false], ['Sand', false]])!, /right/);
  assert.match(options([['Ice', false], ['Sand', false], [' ', true]])!, /right/);
});
test('from a worksheet only questions with exactly one right option', () => {
  const made = answer('W', [asks('Choose', [
    { question: 'Which is rough?', options: ['A) Ice', 'B) Sand'], answer: 'B) Sand' }, { question: 'Tell about drag.', answer: 'Friction in air.' },
    { question: 'No answer given', options: ['A) One', 'B) Two'], answer: '' }])]);
  assert.deepEqual(fromMade(made).map((q) => [q.text, q.options]), [['Which is rough?', [{ text: 'Ice', right: false }, { text: 'Sand', right: true }]]]);
});
