import assert from 'node:assert/strict';
import test from 'node:test';
import { paperLines, type Attempt } from './paper.ts';
import { fromClass } from '../shared/class-quiz.ts';
import { chosenThen, fromBank, inPlace } from './quiz-rules.ts';

const lines = (questions: ReturnType<typeof fromBank>[], answers: Record<string, unknown>) => paperLines({ questions, result: { answers } as unknown as Attempt }).map((l) => l.status);

test('a bank question: the words say what is right; when they name no option, the tick does', () => {
  const options = [{ text: ' 10 ' }, { text: '12', isCorrect: true }];
  assert.equal(fromBank({ _id: 'a', questionText: 'x', options, correctAnswer: '10' }).correctAnswer, '10');
  assert.equal(fromBank({ _id: 'a', questionText: 'x', options, correctAnswer: 'B' }).correctAnswer, '12');
});
test('right, wrong and left out in a quiz of the bank', () => {
  const q = (id: string) => fromBank({ _id: id, options: [{ text: 'Yes' }, { text: 'No' }], correctAnswer: 'Yes' });
  assert.deepEqual(lines([q('a'), q('b'), q('c')], { a: 'Yes', b: 'No' }), ['right', 'wrong', 'left']);
});
test('a class quiz: true or false without options, and a written answer', () => {
  const yes = fromClass({ _id: 't', question: 'x', type: 'true-false', correctAnswer: true }, 0), no = fromClass({ question: 'x', type: 'true-false', correctAnswer: 'false' }, 1), own = fromClass({ _id: 's', question: 'x', type: 'short-answer', correctAnswer: 'Spring balance' }, 2);
  assert.deepEqual([yes.options, yes.correctAnswer, no.correctAnswer, no._id, own.questionType], [['True', 'False'], 'True', 'False', 'q1', 'text']);
  assert.deepEqual(lines([yes, no, own], { t: 'True', q1: 'True', s: ' spring BALANCE' }), ['right', 'wrong', 'right']);
  assert.deepEqual(lines([own], { s: 'balance' }), ['wrong']);
});
test('answers go to the server in the order of the questions, with a hole for an open one', () => {
  const q = ['a', 'b', 'c'].map((_id) => fromBank({ _id, options: [] }));
  assert.deepEqual(inPlace(q, { c: '3', a: '1' }), ['1', null, '3']);
});
test('the review of a day knows only what was chosen', () => assert.deepEqual(chosenThen([{ _id: 'a', userAnswer: 'x' }, { _id: 'b', userAnswer: null }]), { a: 'x' }));
