import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOOLS } from './student-tools.ts';
import { body, byReady, EMPTY, findIn, missing, WHOLE, type Form } from './tool-form.ts';

const form: Form = { ...EMPTY, board: 'CBSE', grade: 'Class 8', subject: 'Science', topic: 'Friction' }, tool = (id: string) => TOOLS.find((t) => t.id === id)!;

test('the whole chapter is sent without a part, a part with its name', () => {
  assert.deepEqual([body(tool('my-study-decks'), form, 's').subTopic, body(tool('my-study-decks'), form, 's').chapterScope], ['', true]);
  const one = body(tool('my-study-decks'), { ...form, part: 'Rolling friction' }, 's');
  assert.deepEqual([one.subTopic, one.chapterScope], ['Rolling friction', false]);
  assert.equal(form.part, WHOLE);
});
test('only tests and practice send a level, only the test a time', () => {
  assert.equal('difficulty' in body(tool('chapter-summary-creator'), form, 's'), false);
  assert.deepEqual([body(tool('smart-qa-practice-generator'), { ...form, count: '50' }, 's')].map((b) => [b.difficulty, b.questionCount, 'duration' in b]), [['medium', '20', false]]);
  assert.deepEqual([body(tool('mock-test-builder'), { ...form, count: '50' }, 's')].map((b) => [b.questionCount, b.duration]), [['50', '30']]);
});
test('a chapter of a link is found with and without its number', () => {
  const list = ['Chapter 8: Friction', '9. Sound', 'Force and Pressure'];
  assert.equal(findIn(list, 'friction'), 'Chapter 8: Friction');
  assert.equal(findIn(list, 'Sound'), '9. Sound');
  assert.equal(findIn(list, 'Light'), '');
  assert.equal(findIn(list, null), '');
});
test('what is missing is named in the order of the form', () => {
  assert.equal(missing({ ...form, subject: '', topic: '' }), 'a subject');
  assert.equal(missing({ ...form, topic: '' }), 'a chapter');
  assert.equal(missing(form), '');
});
test('homework sends only its time, a worksheet asks for twenty questions', () => {
  const sent = (more: ('time' | 'twenty')[]) => { const b = body({ id: 'x', name: 'x', text: 'x', picture: 'bulb', more }, form, 's'); return [b.difficulty, b.questionCount, b.duration]; };
  assert.deepEqual([sent(['time']), sent(['twenty'])], [[undefined, undefined, '30'], [undefined, '20', undefined]]);
});
test('chapters with a finished text stand first; without an answer of the server the list stays as it is', () => {
  const list = ['1. Force', '2. Friction', '3. Sound'];
  assert.deepEqual(byReady(list, ['Sound']).map((o) => [o.value, 'group' in o && o.group === 'Ready now']), [['3. Sound', true], ['1. Force', false], ['2. Friction', false]]);
  assert.deepEqual(byReady(list, []), byReady(list));
  assert.equal('group' in byReady(list)[0], false);
});
