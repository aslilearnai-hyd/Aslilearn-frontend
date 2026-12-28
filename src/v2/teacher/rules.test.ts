import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inOrder, isQuiet, lessonNow, newAddress, present, roomOf, taught, type ClassRow, type Pupil } from './rules.ts';
import type { Lesson } from '../shared/timetable.ts';

const now = new Date('2026-12-28T10:00:00');
const pupil = (more: Partial<Pupil>): Pupil => ({ _id: 'p', fullName: 'Asha', email: 'a@x.in', ...more });
const cls = (more: Partial<ClassRow>): ClassRow => ({ _id: 'c', classNumber: '8', section: 'A', subjects: [], schedule: 'Not scheduled', room: 'Room 8A', ...more });
const lesson = (from: string, to: string, more: Partial<Lesson> = {}): Lesson => ({ _id: from, date: '2026-12-28T00:00:00.000Z', startTime: from, endTime: to, sessionType: 'Lecture', subjectId: { name: 'Science' }, ...more });

test('the server still lists students the school has removed: they are not in the class', () => {
  assert.deepEqual(present([pupil({ _id: 'a' }), pupil({ _id: 'b', deletedAt: '2026-12-24' })]).map((p) => p._id), ['a']);
});
test('students stand in order of their names', () => {
  assert.deepEqual(present([pupil({ fullName: 'zara' }), pupil({ fullName: 'Asha' })]).map((p) => p.fullName), ['Asha', 'zara']);
});
test('quiet: not here for 7 days, or never; a switched-off account cannot come', () => {
  assert.equal(isQuiet(pupil({ lastLogin: '2026-12-27T10:00:00Z' }), now), false);
  assert.equal(isQuiet(pupil({ lastLogin: '2026-12-20T09:00:00' }), now), true);
  assert.equal(isQuiet(pupil({}), now), true);
  assert.equal(isQuiet(pupil({ isActive: false }), now), false);
});
test('classes by number, then by section: 5, 8A, 8B, 10', () => {
  const list = inOrder([cls({ classNumber: '10' }), cls({ section: 'B' }), cls({}), cls({ classNumber: '5' })]);
  assert.deepEqual(list.map((c) => c.classNumber + c.section), ['5A', '8A', '8B', '10A']);
});
test('a room that the server only made up from the class is not a room', () => {
  assert.equal(roomOf(cls({})), '');
  assert.equal(roomOf(cls({ room: 'Science lab 2' })), 'Science lab 2');
  assert.equal(roomOf(cls({ room: '—' })), '');
});
test('subjects of a class: the ones given to this teacher there; else the own ones; else all of the class', () => {
  const subjects = [{ id: 'm', name: 'Mathematics' }, { id: 's', name: 'Science' }];
  assert.deepEqual(taught(cls({ subjects, assignmentSubjectIds: ['s'] }), ['m']), ['Science']);
  assert.deepEqual(taught(cls({ subjects, assignmentSubjectIds: [] }), ['m']), ['Mathematics']);
  assert.deepEqual(taught(cls({ subjects }), []), ['Mathematics', 'Science']);
});
test('the lesson that runs or comes next today; breaks and cancelled ones are skipped', () => {
  const day = [lesson('11:15', '12:00'), lesson('08:30', '09:15'), lesson('9:30', '10:15')];
  assert.equal(lessonNow(day, now)?._id, '9:30');
  assert.equal(lessonNow([lesson('9:30', '10:15', { status: 'Cancelled' }), lesson('11:15', '12:00')], now)?._id, '11:15');
  assert.equal(lessonNow([lesson('08:30', '09:15')], now), undefined);
  assert.equal(lessonNow([lesson('11:00', '12:00', { date: '2026-12-29T00:00:00.000Z' })], now), undefined);
});
test('addresses of the old dashboard lead to the new pages', () => {
  assert.equal(newAddress('tab=classes'), '/teacher/classes');
  assert.equal(newAddress('tab=edu-ott'), '/edu-ott');
  assert.equal(newAddress('tab=overview'), '');
  assert.equal(newAddress(''), '');
});
