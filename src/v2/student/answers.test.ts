import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asNumber, chosen, rightOnes, type Question } from '../shared/question.ts';

const options = (...texts: string[]) => texts.map((text, i) => ({ _id: `id${i}`, text }));
const q = (list: Question['options'], correctAnswer: unknown, more: Partial<Question> = {}): Question => ({ _id: 'q', questionText: '', questionType: 'mcq', marks: 1, options: list, correctAnswer, ...more });

/** The places the server takes as right (backend/utils/exam-answer-grading.js). */
const PAPERS: [string, Question, number[]][] = [
  ['a number that is also a place', q(options('$2$', '$3$', '$4$', '$5$'), '4'), [2]],
  ['a number with dollars', q(options('$1$', '$2$', '$3$', '$4$'), '2'), [1]],
  ['numbers with a point', q(options('1.', '2.', '3.', '4.'), '2'), [1]],
  ['letter', q(options('Water', 'Air', 'Fire'), 'B'), [1]],
  ['id', q(options('Water', 'Air', 'Fire'), 'id2'), [2]],
  ['the word option', q(options('Water', 'Air', 'Fire'), 'Option 1'), [0]],
  ['place', q(options('Water', 'Air', 'Fire'), 1), [1]],
  ['other spacing', q(options('$x^2 + 1$', '$x$'), 'x^2+1'), [0]],
  ['many', q(options('X', 'Y', 'Z'), ['X', 'C'], { questionType: 'multiple' }), [0, 2]],
  ['ticked options, when the words are no option', q([{ _id: 'a', text: 'X', isCorrect: true }, { _id: 'b', text: 'Y', isCorrect: true }, { _id: 'c', text: 'Z' }], ['X', 'the y one'], { questionType: 'multiple' }), [0, 1]],
];
for (const [name, paper, places] of PAPERS) test(`the right options: ${name}`, () => assert.deepEqual(rightOnes(paper), places));
test('options that differ only in big and small letters: the one that was chosen', () => {
  const paper = q(options('TT', 'Tt', 'tt'), 'Tt');
  assert.deepEqual([chosen(paper, 'TT'), chosen(paper, 'tt'), rightOnes(paper)], [[0], [2], [1]]);
});
test('a number is a number, and nothing is joined together', () => {
  assert.deepEqual(['12', ' −3 ', '4.5', '.5', '12.'].map(asNumber), ['12', '-3', '4.5', '.5', '12.']);
  assert.deepEqual(['', '-', '.', '-.', '1/2', '2e3', '4 cm', '3.1.4', '1,000'].map(asNumber), Array(9).fill(null));
});
