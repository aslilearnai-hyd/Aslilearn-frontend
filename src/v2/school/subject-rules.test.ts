import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ClassRow, Teacher } from './rules.ts';
import { byNumber, bySubject, foreignOf, heldOf, keepCopies, looseClasses, plan, planBody, teachersBeside, teachersIn, teachersOf, untaught, type Subject } from './subject-rules.ts';

const sub = (id: string, variantIds = [id]): Subject => ({ _id: id, title: id, variantIds, teachers: [] });
const maths = sub('m1', ['m1', 'm2']), science = sub('s1'), all = [maths, science];
const cls = (id: string, held: string[], classNumber = '9'): ClassRow => ({ id, classNumber, section: 'A', teachers: [], assignedSubjects: held.map((_id) => ({ _id, name: _id })) });
const teacher = (subjects: string[], assignments: [string, string][], assignedClassIds: string[] = []): Teacher => ({
  _id: 't', fullName: 'T', email: 't@x.in', subjects: subjects.map((_id) => ({ _id, name: _id })), assignedClassIds, assignments: assignments.map(([classId, subjectId]) => ({ classId, subjectId })) });

test('a class that holds the other copy of a subject shows it, and keeps that copy', () => {
  assert.deepEqual(heldOf(['m2'], all), ['m1']); assert.deepEqual(keepCopies(['m2'], all, ['m1', 's1']), ['m2', 's1']); assert.deepEqual(keepCopies(['m2'], all, []), []);
});
test('what the list of the school does not know stays', () => { assert.deepEqual([foreignOf(['x', 'm2'], all), keepCopies(['x', 'm2'], all, ['s1'])], [['x'], ['s1', 'x']]); });
test('the plan of a teacher: saved without a change it is the same', () => {
  const t = teacher(['m2', 's1'], [['a', 'm2'], ['b', 's1']]), classes = [cls('a', ['m2']), cls('b', ['s1'])];
  assert.deepEqual(plan(t, all), { m1: ['a'], s1: ['b'] });
  assert.deepEqual(planBody(t, plan(t, all), all, classes), { subjectIds: ['m2', 's1'], assignments: [{ classId: 'a', subjectId: 'm2' }, { classId: 'b', subjectId: 's1' }] });
});
test('a new class gets the copy it has itself, and the teacher gets it too', () => {
  const body = planBody(teacher(['m1'], []), { m1: ['a'] }, all, [cls('a', ['m2'])]);
  assert.deepEqual(body, { subjectIds: ['m1', 'm2'], assignments: [{ classId: 'a', subjectId: 'm2' }] });
});
test('IIT subjects are saved per class: class 8 gets the copy of class 8, not the first one', () => {
  const each = ['10', '6', '8'].map((n) => ({ _id: `b${n}`, name: `Mathematics_${n}`, productCategory: 'BETA' }));
  const [beta] = bySubject([{ ...each[0], name: 'Mathematics', variantIds: ['b10', 'b6', 'b8'] }], each), classes = [cls('a', [], '8'), cls('b', [], '6')];
  assert.equal(beta._id, 'b10');
  assert.deepEqual(keepCopies([], [beta], ['b10'], '8'), ['b8']);
  assert.deepEqual(planBody(teacher([], []), { b10: ['a', 'b'] }, [beta], classes),
    { subjectIds: ['b8', 'b6'], assignments: [{ classId: 'a', subjectId: 'b8' }, { classId: 'b', subjectId: 'b6' }] });
  // a teacher file knows no class yet, so it saved the first copy
  assert.deepEqual(planBody(teacher(['b10'], []), { b10: ['a'] }, [beta], classes).subjectIds, ['b8']);
  assert.deepEqual(planBody(teacher(['b10'], []), { b10: [] }, [beta], classes).subjectIds, ['b10']);
});
test('the shared Maths stays the one for every class', () => {
  const [shared] = bySubject([{ _id: 'm', name: 'Maths', variantIds: ['m', 'm8'] }], [{ _id: 'm', name: 'Maths' }, { _id: 'm8', name: 'Mathematics_8' }]);
  assert.deepEqual(keepCopies([], [shared], ['m'], '8'), ['m']);
});
test('a deleted class falls out, a subject the list does not know stays', () => {
  const t = teacher(['x', 's1'], [['a', 'x'], ['gone', 's1'], ['gone', 'x']]);
  assert.deepEqual(planBody(t, plan(t, all), all, [cls('a', [])]), { subjectIds: ['s1', 'x'], assignments: [{ classId: 'a', subjectId: 'x' }] });
});
test('old records: classes without a subject, by id or by number', () => {
  const classes = [cls('a', []), cls('b', [], '8')];
  assert.deepEqual([looseClasses(teacher([], [], ['a']), classes), looseClasses(teacher([], [], ['8']), classes), looseClasses(teacher([], [['a', 's1']], ['a']), classes)].map((l) => l.map((c) => c.id)), [['a'], ['b'], []]);
  assert.equal(teachersBeside(classes[1], [teacher([], [], ['8'])]).length, 1);
});
test('who teaches a subject in a class', () => {
  const t = teacher([], [['a', 'm2']]); assert.deepEqual([teachersIn(cls('a', []), 'm1', all, [t]).length, teachersIn(cls('a', []), 's1', all, [t]).length], [1, 0]);
});

test('History and Geography are two subjects, Maths and Maths_9 one, also when the list hides the copy', () => {
  const each = [{ _id: 'h', name: 'HISTORY' }, { _id: 'g', name: 'GEOGRAPHY' }, { _id: 'm', name: 'MATHS' }, { _id: 'm9', name: 'Mathematics_9' }, { _id: 'p', name: 'Physics' }, { _id: 'pb', name: 'Physics', productCategory: 'BETA' }, { _id: 'far', name: 'French' }];
  const listed = [{ _id: 'g', name: 'GEOGRAPHY', variantIds: ['g', 'h'] }, { _id: 'm', name: 'MATHS', variantIds: ['m'] }, { _id: 'p', name: 'Physics' }, { _id: 'pb', name: 'Physics', productCategory: 'BETA' }];
  const made = bySubject(listed, each), of = (id: string) => made.find((s) => s.variantIds.includes(id))!;
  assert.deepEqual(made.map((s) => s.variantIds), [['g'], ['h'], ['m', 'm9'], ['p'], ['pb']]);
  assert.equal(of('pb').title, 'Physics IIT Beta');
  assert.deepEqual(keepCopies(['h', 'g'], made, ['h']), ['h']);
});
test('a subject that only a switched-off teacher has is untaught, and the class is not empty', () => {
  const off = { ...teacher([], [['a', 'm2']]), isActive: false }, c = cls('a', ['m1', 's1']);
  assert.deepEqual([untaught(c, all, [off]).length, untaught(c, all, [teacher([], [['a', 'm2']])]).map((s) => s._id), teachersOf(c, [off]).length], [2, ['s1'], 1]);
});
test('old records with a number', () => { assert.equal(byNumber(['8'], [teacher([], [], ['8']), teacher([], [], ['a'])]).length, 1); });
