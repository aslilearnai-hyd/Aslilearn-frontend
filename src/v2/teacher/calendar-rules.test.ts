import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventsOf, type FromServer } from './calendar-rules.ts';
import type { Work } from './homework-rules.ts';

const now = new Date(2026, 11, 25, 10);
const exam = (id: string, from: string, to: string): FromServer => ({ id: `exam-${id}`, title: id, startDate: from, endDate: to, eventType: 'exam', classNumber: '8' });
const work = (id: string, more: Partial<Work>) => ({ _id: id, title: id, mine: true, open: true, deadline: '2026-12-26T12:00:00', classNumber: '8', ...more }) as Work;

test('an exam stands on its first and last day; only one of the own classes can be opened', () => {
  const list = eventsOf({ live: [], work: [], own: [{ _id: 'a' }], school: [exam('a', '2026-12-24T08:00:00', '2026-12-28T20:00:00'), exam('b', '2026-12-29T08:00:00', '2026-12-29T20:00:00')] }, now);
  assert.deepEqual(list.map((e) => [e.id, e.kind, e.tone, e.path]), [
    ['a-first', 'Exam', 'warn', '/teacher/exams/a'], ['a-last', 'Exam, last day', 'warn', '/teacher/exams/a'], ['b-first', 'Exam', 'info', undefined]]);
  assert.equal(list[0].note, 'Class 8, opens 8:00 am');
});
test('homework: the own one with a last day', () => {
  const list = eventsOf({ live: [], own: [], school: [], work: [work('mine', {}), work('of others', { mine: false }), work('no day', { deadline: undefined })] }, now);
  assert.deepEqual(list.map((e) => [e.id, e.path]), [['mine', '/teacher/homework?id=mine']]);
});
test('an event of the school keeps its days', () => {
  const [e] = eventsOf({ live: [], own: [], work: [], school: [{ id: 'h', title: 'Holiday', startDate: '2026-12-30', endDate: '2026-12-31', eventType: 'admin_event' }] }, now);
  assert.deepEqual([e.day, e.lastDay, e.kind], ['2026-12-30', '2026-12-31', 'School event']);
});
