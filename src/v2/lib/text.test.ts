import test from 'node:test';
import assert from 'node:assert/strict';
import { csv, classWords, plural, sortBy, tidy } from './text.ts';

test('plural never writes "(s)" (B-02)', () => {
  assert.equal(plural(1, 'student'), '1 student');
  assert.equal(plural(0, 'student'), '0 students');
  assert.equal(plural(1603, 'student'), '1,603 students');
  assert.equal(plural(2, 'class', 'classes'), '2 classes');
});
test('sortBy orders numbers as numbers, names without case, blanks last both ways', () => {
  const rows = [{ n: 'zoya', s: 9 }, { n: 'Aarav', s: 100 }, { n: 'Meera', s: null }];
  assert.deepEqual(sortBy(rows, (r) => r.s, 'up').map((r) => r.s), [9, 100, null]);
  assert.deepEqual(sortBy(rows, (r) => r.s, 'down').map((r) => r.s), [100, 9, null]);
  assert.deepEqual(sortBy(rows, (r) => r.n, 'up').map((r) => r.n), ['Aarav', 'Meera', 'zoya']);
  assert.deepEqual(sortBy([{ c: '10A' }, { c: '8B' }], (r) => r.c, 'up').map((r) => r.c), ['8B', '10A']);
  assert.equal(rows[0].n, 'zoya', 'the input is not changed');
});
test('tidy: "(s)" from the backend becomes a normal word', () => {
  assert.equal(tidy('You logged in on 1 day(s) this week.'), 'You logged in on 1 day this week.');
  assert.equal(tidy('You studied in 12 session(s) (1 min).'), 'You studied in 12 sessions (1 min).');
  assert.equal(tidy('You teach 3 class(es) today, 1 class(es) tomorrow.'), 'You teach 3 classes today, 1 class tomorrow.');
  assert.equal(tidy('You wrote 2 exam(s), 1 practice set(s)'), 'You wrote 2 exams, 1 practice set');
});
test('a class is named once, however it is stored', () => {
  assert.deepEqual(['8', 'Class 8', 'class 10', '9A'].map(classWords), ['Class 8', 'Class 8', 'Class 10', 'Class 9A']);
});

test('a cell for Excel is never a formula; a number stays a number', () => {
  for (const bad of ['=1+1', '+1+1', '@SUM(1)', '\t=1', '\r=1', '-a1', "-2+3+cmd|' /C calc'!A0"]) assert.equal(csv([[bad]]), `"'${bad}"`);
  assert.equal(csv([[-5, '-1.5', '-1,200', '-12%', 'Asha "A"', null]]), '"-5","-1.5","-1,200","-12%","Asha ""A""",""');
});
