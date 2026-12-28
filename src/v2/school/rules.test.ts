import assert from 'node:assert/strict';
import { test } from 'node:test';
import { longName } from '../shared/people.ts';
import { byClass, latestRisks, madeAt, needs, newAddress, type ClassRow, type Pupil, type Teacher } from './rules.ts';

const pupil = (id: string, assignedClass?: string | null): Pupil => ({ _id: id, fullName: `Student ${id}`, email: `${id}@x.in`, assignedClass });
const cls = (id: string, more: Partial<ClassRow> = {}): ClassRow => ({ id, classNumber: '8', section: 'A', assignedSubjects: [{ _id: 's', name: 'Science' }], teachers: [{ id: 't', name: 'Priya' }], ...more });
const teacher = (more: Partial<Teacher> = {}): Teacher => ({ _id: 't', fullName: 'Priya', email: 't@x.in', subjects: [], assignedClassIds: ['a'], assignments: [{ classId: 'a', subjectId: 's' }], ...more });
const seats = { totalStudents: 1, totalTeachers: 1, licensedStudents: 0, licensedTeachers: 0 };
const titles = (d: Partial<Parameters<typeof needs>[0]>) => needs({ pupils: [], classes: [cls('a')], teachers: [teacher()], subjects: [], seats, ...d }, longName).map((n) => n.title);

test('a student in a deleted class counts as without a class', () => {
  const { of, none } = byClass([pupil('1', 'a'), pupil('2', 'gone'), pupil('3', null)], [cls('a')]);
  assert.deepEqual([of.get('a')!.length, none.map((p) => p._id)], [1, ['2', '3']]);
});
test('a class with a teacher, but none for its subject', () => { assert.deepEqual(titles({ teachers: [teacher({ assignments: [] })] }), ['1 class with a subject that nobody teaches']); });
test('a school in order needs nothing', () => { assert.deepEqual(titles({ pupils: [pupil('1', 'a')] }), []); });
test('what is missing is told, with the right number', () => {
  assert.deepEqual(titles({ pupils: [pupil('1')], classes: [cls('a', { assignedSubjects: [], teachers: [] })], teachers: [teacher({ _id: 'free' })] }),
    ['1 student without a class', '1 class without subjects', '1 teacher without a class']);
});
test('a teacher whose old record names the class by its number has a class', () => {
  assert.deepEqual(titles({ teachers: [teacher({ assignedClassIds: ['8'], assignments: [{ classId: 'a', subjectId: 's' }] })] }), []);
});
test('a finished class needs no teacher and a switched-off teacher no class', () => {
  assert.deepEqual(titles({ classes: [cls('f', { classNumber: 'Finished', assignedSubjects: [], teachers: [] })], teachers: [teacher({ isActive: false, assignedClassIds: [] })] }), []);
});
test('seats: 0 agreed is no limit; told when nearly or quite full', () => {
  const s = (used: number, all: number) => titles({ seats: { ...seats, totalStudents: used, licensedStudents: all } });
  assert.deepEqual([s(500, 0), s(94, 100), s(95, 100), s(99, 100), s(100, 100)], [[], [], ['Only 5 student seats left'], ['Only 1 student seat left'], ['No seat left for students']]);
});
test('one line for each student: the newest report, and only of students who are still here', () => {
  const r = (id: string, who: string) => ({ _id: id, studentId: { _id: who, fullName: who }, riskScore: 80 });
  assert.deepEqual(latestRisks([r('1', 'x'), r('2', 'x'), r('3', 'gone'), { _id: '4', studentId: null, riskScore: 1 }], [pupil('x')]).map((x) => x._id), ['1']);
});
test('the day of a report stands in its id', () => { assert.equal(madeAt('6b30ba280407240c27e403dc').getFullYear(), 2026); });
test('a finished class is not called Class Finished', () => {
  assert.deepEqual([longName({ classNumber: 'Finished', section: 'A' }), longName({ classNumber: 'Finished' }), longName({ classNumber: '8', section: 'A' })], ['Finished A', 'Finished', 'Class 8A']);
});
test('old addresses lead to the new pages', () => { assert.deepEqual([newAddress('?tab=eduott'), newAddress('?tab=overview'), newAddress('')], ['/edu-ott', '', '']); });
