import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey } from '../lib/dates.ts';
import { clock, count, schoolWeek, weekTable, type Lesson } from './timetable.ts';

const lesson = (date: string, startTime: string, endTime: string, more: Partial<Lesson> = {}): Lesson => ({ _id: date + startTime, date: `${date}T00:00:00.000Z`, startTime, endTime, sessionType: 'Lecture', ...more });
const monday = new Date(2026, 11, 21);

test('the school week starts on Monday; on a Sunday it is the next week', () => {
  assert.equal(dayKey(schoolWeek(new Date(2026, 11, 26, 18))), '2026-12-21'); // Saturday
  assert.equal(dayKey(schoolWeek(new Date(2026, 11, 21, 0, 5))), '2026-12-21');
  assert.equal(dayKey(schoolWeek(new Date(2026, 11, 27, 9))), '2026-12-28');
});

test('one line per time, one place per day, free places stay empty', () => {
  const { days, times } = weekTable([lesson('2026-12-22', '10:00', '10:45'), lesson('2026-12-21', '08:30', '09:15'), lesson('2026-12-22', '08:30', '09:15')], monday);
  assert.equal(days.length, 6);
  assert.deepEqual(times.map((t) => t.key), ['08:30-09:15', '10:00-10:45']);
  assert.deepEqual(times[0].lessons.map((l) => l.length), [1, 1, 0, 0, 0, 0]);
  assert.deepEqual(times[1].lessons.map((l) => l.length), [0, 1, 0, 0, 0, 0]);
});

test('Sunday shows only when there is a lesson; two lessons at one time both stay', () => {
  const { days, times } = weekTable([lesson('2026-12-27', '08:30', '09:15'), lesson('2026-12-27', '08:30', '09:15', { _id: 'b' })], monday);
  assert.equal(days.at(-1), '2026-12-27');
  assert.equal(times[0].lessons[6].length, 2);
});

test('clock', () => { assert.equal(clock('13:05'), '1:05 pm'); assert.equal(clock('08:30'), '8:30 am'); assert.equal(clock('8:30'), '8:30 am'); assert.equal(clock('00:15'), '12:15 am'); });

test('a mistyped time shows as the school wrote it and does not break the page', () => {
  for (const wrong of ['09:60', '9:00 AM', '25:00', '']) assert.equal(clock(wrong), wrong);
});

test('lunch and breaks are not counted as lessons', () => {
  assert.equal(count([lesson('2026-12-21', '08:30', '09:15'), lesson('2026-12-21', '12:00', '12:30', { subjectId: { name: 'Lunch Break' }, sessionType: 'Activity' })]), 1);
});

test('times sort by the clock, also when a school wrote 8:30 without the 0', () => {
  assert.deepEqual(weekTable([lesson('2026-12-21', '10:00', '10:45'), lesson('2026-12-21', '8:30', '9:15')], monday).times.map((t) => t.from), ['8:30', '10:00']);
});
