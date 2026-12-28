import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listLines, withoutListMark } from './list-lines.ts';

test('only the mark at the start goes, numbers in the sentence stay', () => {
  assert.equal(withoutListMark('The push is 5 N and 20 cm long'), 'The push is 5 N and 20 cm long');
  assert.equal(withoutListMark('- one'), 'one');
  assert.equal(withoutListMark(' 12) twelve'), 'twelve');
  assert.equal(withoutListMark('3. three'), 'three');
  assert.equal(withoutListMark('1.5 kg of sand'), '1.5 kg of sand');
  assert.equal(withoutListMark('-5 is less than 0'), '-5 is less than 0');
  assert.equal(withoutListMark('**Bold** word'), '**Bold** word');
});
test('lines are cut before they are cleaned: a cleaner that joins lines loses no bullet', () => {
  const joins = (v: unknown) => String(v).replace(/\s+/g, ' ').trim();
  assert.deepEqual(listLines('- one\n- two; three\n\n- 4 more', joins), ['one', 'two; three', '4 more']); // a sentence with ";" stays whole
  assert.deepEqual(listLines('one; two; three', joins), ['one', 'two', 'three']);
  assert.deepEqual(listLines(['a', '', 'b\nc'], joins), ['a', 'b c']);
  assert.deepEqual(listLines(undefined, joins), []);
});
