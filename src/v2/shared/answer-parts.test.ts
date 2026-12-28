import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listed, answer, ask, asks, byKind, lines, list, rows, steps, terms, text, withKey, type Part } from './answer-parts.ts';

const asked = (p: Part) => (p.kind === 'asks' ? p.asks : []);

test('the right option is found by letter, by words and by a full answer line', () => {
  for (const a of ['B', '(b)', 'B) Friction', 'friction']) assert.deepEqual(ask({ question: 'Q1. Which force?', options: ['A) Gravity', 'B) Friction'], answer: a }).options, [{ text: 'Gravity', right: false }, { text: 'Friction', right: true }], a);
  assert.equal(ask({ question: 'Which?', options: ['One', 'Two'], answer: 'nothing of this' }).options.some((o) => o.right), false);
});
test('question and answer in one line are cut apart', () => {
  const q = ask('2. What is drag? — Friction in air.');
  assert.deepEqual([q.text, q.answer], ['What is drag?', 'Friction in air.']);
});
test('empty and repeated parts go, and one question stands only once', () => {
  const a = answer('**Friction**', [text('One', 'Same words.'), text('Two', 'same words'), list('Three', []), asks('Four', ['Why?', 'How?']), asks('Five', ['why'])]);
  assert.equal(a.title, 'Friction');
  assert.deepEqual(a.parts.map((p) => p.title), ['One', 'Four']);
});
test('a term is a name with its meaning; the marks of a text file go', () => {
  assert.deepEqual(terms('T', [{ text: '**Drag:** friction in air' }, { term: 'Lift', definition: 'Lift' }]), { title: 'T', kind: 'terms', terms: [{ name: 'Drag', text: 'friction in air' }, { name: '', text: 'Lift' }] });
});
test('answers of a list go to the questions without one', () => {
  const groups = withKey([asks('A', ['One?']), asks('B', ['Two?', { question: 'Three?', answer: 'own' }])], 'Q1. first\nB1. second\nQ3. third');
  assert.deepEqual(groups.flatMap(asked).map((q) => q.answer), ['first', 'second', 'own']);
});
test('a mock test has choosing first and writing after it', () => {
  const [pick, write] = byKind([asks('MCQs', ['Open?', { question: 'Pick?', options: ['a', 'b'], answer: 'A' }]), asks('Short', ['Second?'])]);
  assert.deepEqual([asked(pick).map((q) => q.text), asked(write).map((q) => q.text)], [['Pick?'], ['Open?', 'Second?']]);
});
test('as plain text the answers stand at the end', () => {
  const out = lines(answer('T', [asks('Check', [{ question: 'Pick?', options: ['x', 'y'], answer: 'B', explanation: 'because' }])]));
  assert.deepEqual(out.map((l) => l.text), ['T', 'Check', '1. Pick?', 'A) x', 'B) y', 'Answers', '1. B) y (because)']);
});
test('a list the server glued together is a list again; a comma in a sentence stays', () => {
  assert.deepEqual(steps('', 'Pull the block (5 minutes).,Read the balance.,Write it down.'), { title: '', kind: 'steps', items: ['Pull the block (5 minutes).', 'Read the balance.', 'Write it down.'] });
  assert.deepEqual(steps('', 'Take salt, water and $f(2),3$.'), { title: '', kind: 'steps', items: ['Take salt, water and $f(2),3$.'] });
});
test('"question — Answer: words" is a question with its answer', () => {
  assert.deepEqual([ask('What is drag? — Answer: Friction in air.')].map((q) => [q.text, q.answer]), [['What is drag?', 'Friction in air.']]);
});
test('the table: one line for each question, with as many options as the longest', () => {
  const a = answer('T', [text('Read', 'One.\nTwo.'), asks('Q', [{ question: 'Which?', options: ['A) x', 'B) y'], answer: 'B', marks: 2 }, 'Why? — So.']), terms('Words', [{ name: 'Drag', text: 'in air' }])]);
  assert.deepEqual(rows(a), [
    ['Part', 'Text', 'Option A', 'Option B', 'Answer', 'Why', 'Marks'], ['Read', 'One.', '', '', '', '', ''], ['Read', 'Two.', '', '', '', '', ''],
    ['Q', 'Which?', 'x', 'y', 'y', '', '2'], ['Q', 'Why?', '', '', 'So.', '', ''], ['Words', 'Drag', '', '', 'in air', '', ''],
  ]);
});

test('a list that the server saved as one text is still a list: 1 in 8 saved study schedules has it', () => {
  assert.deepEqual(listed('Can I name the parts?\n- Can I draw them?'), ['Can I name the parts?', 'Can I draw them?']);
  assert.deepEqual(listed(['one', 'two']), ['one', 'two']);
  assert.equal(listed(undefined), undefined);
});
