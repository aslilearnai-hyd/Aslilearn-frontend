import assert from 'node:assert/strict';
import { test } from 'node:test';
import { forServer, given, handIns, isLate, wrongIn, type Draft, type Given } from './homework-rules.ts';
import type { Pupil } from './rules.ts';

const now = new Date('2026-12-27T10:00:00');
const pupil = (id: string, classNumber: string): Pupil => ({ _id: id, fullName: id, email: `${id}@x.in`, assignedClass: { _id: classNumber, classNumber } });
const pupils = [pupil('a', '9'), pupil('b', '9'), pupil('c', '6')];
const work = (id: string, more: Partial<Given['homework']> = {}, by: string[] = []): Given => ({
  homework: { _id: id, title: id, classNumber: '9', deadline: '2026-12-29T00:00:00.000Z', teacherId: 'me', ...more },
  submissions: by.map((s, i) => ({ _id: id + s + i, studentId: { _id: s, fullName: s }, submissionLink: '/uploads/x.pdf', submittedAt: `2026-12-2${i}T10:00:00.000Z` })),
});

test('of all students of the class: how many handed it in, each one once, the newest file counts; removed ones do not count', () => {
  const [w] = given([work('w', {}, ['a', 'a', 'removed'])], pupils, 'me', ['Science'], [], now);
  assert.equal(w.all, 2);
  assert.deepEqual(w.handed.map((h) => [h.pupil._id, h.submittedAt.slice(8, 10)]), [['a', '21']]);
  assert.deepEqual(w.missing.map((p) => p._id), ['b']);
});
test('homework without a class goes to the class of its subject, as the server shows it', () => {
  const free = work('w', { classNumber: '', subject: { _id: 's', name: 'Science' } });
  assert.deepEqual(given([free], pupils, 'me', ['Science'], [{ _id: 's', name: 'Science', classNumber: '6' }], now)[0].missing.map((p) => p._id), ['c']);
  assert.equal(given([work('w', { classNumber: '', subject: { _id: 'x', name: 'Science_9' } })], pupils, 'me', ['Science'], [], now)[0].all, 2);
  assert.equal(given([work('w', { classNumber: '' })], pupils, 'me', ['Science'], [], now)[0].all, 3);
});
test('homework of a class the teacher does not have is not listed, unless they gave it; who is switched off is not missing', () => {
  const list = given([work('theirs', { classNumber: '8', teacherId: 'x' }), work('mine', { classNumber: '8' })], pupils, 'me', ['Science'], [], now);
  assert.deepEqual(list.map((w) => w._id), ['mine']);
  const off = given([work('w', {}, ['a'])], pupils.map((p) => ({ ...p, isActive: false })), 'me', ['Science'], [], now)[0];
  assert.deepEqual([off.handed.length, off.missing.length], [1, 0]);
});
test('own homework, and homework that is open: the last day itself still counts', () => {
  const list = given([work('w'), work('other', { teacherId: 'x' }), work('today', { deadline: '2026-12-27T00:00:00.000Z' }), work('over', { deadline: '2026-12-26T00:00:00.000Z' })], pupils, 'me', ['Science'], [], now);
  assert.deepEqual(list.map((w) => [w._id, w.mine, w.open]), [['today', true, true], ['w', true, true], ['other', false, true], ['over', true, false]]);
});
test('homework of a subject the teacher does not teach comes only when it was handed in: it is left out', () => {
  const of = (name: string) => ({ teacherId: 'x', subject: { _id: name, name } });
  const list = given([work('maths', of('Mathematics'), ['a']), work('science', of('SCIENCE_9'), ['a']), work('nobody yet', of('Sci')), work('mine', { subject: { _id: 'h', name: 'Hindi' } }, ['a'])],
    pupils, 'me', ['Science'], [], now);
  assert.deepEqual(list.map((w) => w._id).sort(), ['mine', 'nobody yet', 'science']);
});
test('what comes back: the newest first; late is after the last day, not on it', () => {
  const list = handIns(given([work('w', { deadline: '2026-12-20T00:00:00.000Z' }, ['a', 'b'])], pupils, 'me', ['Science'], [], now));
  assert.deepEqual(list.map((h) => [h.pupil._id, h.work._id, isLate(h, h.work)]), [['b', 'w', true], ['a', 'w', false]]);
});
const draft: Draft = { title: ' Sums ', description: '', subject: 's', to: '9', topic: '', date: '2026-12-27', deadline: '2026-12-27', address: '' };
test('new homework: what is missing is said at its field, and the last day may be today', () => {
  assert.deepEqual(wrongIn(draft, true), {});
  assert.deepEqual(Object.keys(wrongIn({ ...draft, title: ' ', subject: '', to: '', deadline: '' }, false)), ['title', 'subject', 'to', 'deadline', 'file']);
  assert.ok(wrongIn({ ...draft, deadline: '2026-12-26' }, true).deadline);
  assert.ok(wrongIn({ ...draft, address: 'drive/x' }, false).address);
  assert.deepEqual(wrongIn({ ...draft, address: 'https://drive.google.com/x?y=1' }, false), {});
});
test('what goes to the server', () => {
  assert.deepEqual(forServer(draft, '/uploads/x.pdf'),
    { title: 'Sums', description: '', subject: 's', topic: '', date: '2026-12-27', deadline: '2026-12-27', fileUrl: '/uploads/x.pdf', classNumber: '9' });
});
