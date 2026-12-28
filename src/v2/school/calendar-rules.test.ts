import assert from 'node:assert/strict';
import test from 'node:test';
import { bodyOf, eventsOf, isPast, mistakes } from './calendar-rules.ts';

const NOW = new Date(2026, 11, 27, 12), at = (d: number, h = 10) => new Date(2026, 11, d, h).toISOString();
test('exams, live classes and own events stand in one list', () => {
  const list = eventsOf({
    own: [{ _id: 'e', name: 'Sports day', date: at(30) }, { _id: 'x', name: 'Moved', date: at(30), endDate: at(28) }, { _id: 'l', name: 'Fair', date: at(28), endDate: at(30) }],
    exams: [{ _id: 'a', title: 'Now', startDate: at(26), endDate: at(28), classNumber: '8' }, { _id: 'b', title: 'Later', startDate: at(29), endDate: at(29, 12) }], live: [],
  }, NOW);
  assert.deepEqual(list.map((e) => [e.id, e.tone, e.path, e.lastDay && 'long']), [
    ['a-first', 'warn', '/admin/exams/a', undefined], ['a-last', 'warn', '/admin/exams/a', undefined], ['b-first', 'info', '/admin/exams/b', undefined],
    ['e', 'ok', undefined, undefined], ['x', 'ok', undefined, undefined], ['l', 'ok', undefined, 'long'],
  ]);
});
test('a new event needs a name and a day that is not over', () => {
  assert.deepEqual(mistakes({ name: ' ', date: '2026-12-26', description: '' }, '2026-12-27'), { name: 'Write the name of the event.', date: 'This day is over.' });
  assert.deepEqual(bodyOf({ name: ' A ', date: '2026-12-28', description: '' }), { name: 'A', date: '2026-12-28', description: '' });
});
test('today is not past', () => { assert.equal(isPast(at(27, 1), NOW), false); assert.equal(isPast(at(26, 23), NOW), true); });
