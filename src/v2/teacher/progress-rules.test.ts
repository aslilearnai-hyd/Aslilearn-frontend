import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Work } from './homework-rules.ts';
import { forTips, handedBy, numbersOf, type Doing } from './progress-rules.ts';

const doing = (id: string, more: Partial<Doing['performance']> = {}): Doing => ({
  _id: id, fullName: id, email: `${id}@x.in`,
  performance: { totalExams: 0, averagePercentage: null, overallProgress: 0, learningProgress: 0, dailyAverageWatchTime: 0, ...more },
});
const work = (handed: string[], missing: string[]) => ({ handed: handed.map((_id) => ({ pupil: { _id } })), missing: missing.map((_id) => ({ _id })) }) as unknown as Work;

test('the average of the exams counts only students who wrote one; 0% is a result, not "no exam"', () => {
  const n = numbersOf([doing('a', { totalExams: 2, averagePercentage: 80 }), doing('b', { totalExams: 1, averagePercentage: 0 }), doing('c')]);
  assert.deepEqual([n.exam, n.wrote], [40, 2]);
  assert.equal(numbersOf([doing('c')]).exam, null);
});
test('progress counts everybody, minutes a day only who was here', () => {
  const n = numbersOf([doing('a', { overallProgress: 50, dailyAverageWatchTime: 30 }), doing('b')]);
  assert.deepEqual([n.progress, n.minutes, n.here], [25, 30, 1]);
});
test('nobody at all gives no numbers, not NaN', () => {
  assert.deepEqual(numbersOf([]), { exam: null, wrote: 0, progress: null, minutes: null, here: 0 });
});
test('homework of a student: only what is for this student', () => {
  assert.deepEqual(handedBy([work(['a'], ['b']), work([], ['a']), work(['c'], [])], 'a'), { handed: 1, all: 2 });
});
test('what the tips are made from: the names the server reads', () => {
  const s = forTips('Class 9B', [doing('a', { totalExams: 1, averagePercentage: 45 })], [work(['a'], [])], [
    { studentId: { _id: 'a', fullName: 'a' }, remark: 'Good', isPositive: true }, { studentId: { _id: 'z', fullName: 'z' }, remark: 'No', isPositive: false },
  ]);
  assert.equal(s.scopeLabel, 'Class 9B');
  assert.deepEqual([s.studentCount, s.avgExamScore, s.studentsWithExams], [1, 45, 1]);
  assert.deepEqual([s.students[0].homeworkAssigned, s.students[0].homeworkSubmitted], [1, 1]);
  assert.deepEqual(s.remarksSample.map((r) => r.studentName), ['a']);
});
