import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromAddress, mistakes, phoneDigits, signUpBody, subjectsFor, withOffered } from './signup.ts';
import { withSaved } from '../shared/board-subjects.ts';

const full = { ...fromAddress('?class=Class%208&package=both&track=beta'), fullName: ' Asha Rao ', email: 'asha@example.com ', phone: '+91 98765 43210', schoolName: 'Green School', password: ' secret1 ', interestedSubjects: ['Science'] };

test('the price list fills in class, track and courses; nonsense is left out', () => {
  assert.deepEqual([full.classNumber, full.iitCategories, full.interestedCourses], ['Class 8', ['BETA'], ['Board Exams', 'IIT Foundation']]);
  const none = fromAddress('?class=99&track=x&package=y');
  assert.deepEqual([none.classNumber, none.iitCategories, none.interestedCourses], ['', [], []]);
});
test('a phone number with +91 or 0 in front is the same number', () => {
  assert.deepEqual(['+91 98765 43210', '098765 43210', '98765-43210', '9198765432', '12345'].map(phoneDigits), ['9876543210', '9876543210', '9876543210', '9198765432', '12345']);
});
test('everything that is missing is named at once; a teacher needs no class', () => {
  assert.deepEqual(Object.keys(mistakes(fromAddress(''))), ['fullName', 'email', 'phone', 'password', 'schoolName', 'classNumber', 'interestedCourses', 'interestedSubjects']);
  assert.deepEqual(mistakes(full), {});
  assert.deepEqual(mistakes({ ...full, role: 'teacher', classNumber: '' }), {});
});
test('what is sent has no blanks around and only digits in the phone', () => {
  const b = signUpBody(full);
  assert.deepEqual([b.fullName, b.email, b.password, b.phone, b.accountSource], ['Asha Rao', 'asha@example.com', 'secret1', '9876543210', 'web_register']);
});
test('sign-up takes no email or password that the sign-in page would refuse', () => {
  assert.deepEqual(Object.keys(mistakes({ ...full, email: 'asha@gmail.con', password: 'abcde ' })), ['email', 'password']);
});
test('sign-up asks the server for the subjects of the board and class', () => {
  assert.equal(subjectsFor({ curriculumBoard: 'SSC', classNumber: 'Class 8' }), '/api/public/board-subjects?board=SSC&classes=8&allBoards=false');
  assert.ok(subjectsFor({ curriculumBoard: 'CBSE', classNumber: '' }).includes('classes=6%2C7%2C8%2C9%2C10%2C11%2C12'));
});
test('a new board or class takes away what it does not have, but not while the list is on its way', () => {
  const f = { ...full, interestedSubjects: ['Science', 'Hindi'] };
  assert.deepEqual(withOffered(f, ['Hindi', 'Physics']).interestedSubjects, ['Hindi']);
  assert.deepEqual(withOffered(f, []).interestedSubjects, ['Science', 'Hindi']);
});
test('a new chapter: the saved spelling stays, and no subject stands there twice', () => {
  const groups = [{ title: 'General', subjects: ['Mathematics', 'Science', 'Social Science'].map((name) => ({ value: name, name })) }];
  assert.deepEqual(withSaved(['Maths', 'Social Studies'], groups), ['Maths', 'Social Studies', 'Science']);
});
