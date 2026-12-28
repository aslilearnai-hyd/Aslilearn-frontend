import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ASKS, body, mistakes, type Answers, type Role } from './demo-form.ts';

const filled = (role: Role): Answers => Object.fromEntries(ASKS[role].filter((a) => !a.open).map((a) => [a.name,
  a.kind === 'many' ? [a.options![0].value] : a.options ? a.options[0].value : a.kind === 'email' ? 'a@test.in' : a.kind === 'pin' ? '522001' : '9876543210']));

test('every question with a star is needed, for each role', () => {
  for (const role of Object.keys(ASKS) as Role[]) {
    assert.deepEqual(mistakes(role, filled(role)), {});
    assert.equal(Object.keys(mistakes(role, {})).length, ASKS[role].filter((a) => !a.open).length);
  }
  assert.ok(mistakes('school_admin', { ...filled('school_admin'), pin: '52200' }).pin);
});
test('the leads keep the names of the old form, and every list is there', () => {
  const sent = body('student_parent', filled('student_parent'), '?utm=x');
  assert.deepEqual(Object.keys(sent).sort(), ['academicBoard', 'academicBoards', 'address', 'boardSupport', 'campaign', 'city', 'classNumber', 'classesRequired',
    'classesTaught', 'email', 'iitSupport', 'learningPlan', 'parentName', 'phone', 'programmeInterest', 'role', 'schoolName', 'sourcePage', 'state', 'studentName',
    'subjectsNeedingSupport', 'subjectsTaught']);
  assert.equal(sent.campaign, '?utm=x');
});
