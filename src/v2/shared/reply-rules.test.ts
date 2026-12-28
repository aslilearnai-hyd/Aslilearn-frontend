import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POINT, blocks, marks } from './reply-rules.ts';

test('a point may start with a bold word, a formula, code or another alphabet; a sum is no point', () => {
  for (const l of ['* **2** is prime', '* $pH = 7$ is neutral', '* `n` is a number', '* पौधे हरे हैं', '*   Word', '- 5 apples', '• one']) assert.ok(POINT.test(l), l);
  for (const l of ['* 5 = 20', '* = 3', '**Bold** line', '*slanted* word', '-5 is less than 0']) assert.ok(!POINT.test(l), l);
});
test('code and slanted words lose their marks, sums keep their stars', () => {
  assert.deepEqual(marks('It *must* use `i * i <= n`, now.'), [{ text: 'It ' }, { slant: 'must' }, { text: ' use ' }, { code: 'i * i <= n' }, { text: ', now.' }]);
  for (const t of ['2 * 3 * 4 = 24', '2*3*4', 'a * b', 'one ` alone', '* 5 = 20']) assert.deepEqual(marks(t), [{ text: t }], t);
});
test('a program keeps its lines, also while it is still being written', () => {
  assert.deepEqual(blocks('Look:\n```python\nif a:\n    b\n```\nDone'), [{ text: 'Look:\n' }, { program: 'if a:\n    b' }, { text: 'Done' }]);
  assert.deepEqual(blocks('Look:\n```python\nif a:'), [{ text: 'Look:\n' }, { program: 'if a:' }]);
  assert.deepEqual(blocks('No code'), [{ text: 'No code' }]);
});
