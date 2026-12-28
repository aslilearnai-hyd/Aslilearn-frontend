import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromAddress, mistakes, phoneDigits, signUpBody, subjectsFor } from './signup.ts';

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
test('science is one subject up to class 10, three after it', () => {
  assert.ok(subjectsFor('Class 8').includes('Science') && !subjectsFor('Class 8').includes('Physics'));
  assert.ok(subjectsFor('Class 11').includes('Physics') && !subjectsFor('Class 11').includes('Science'));
  assert.equal(subjectsFor('').length, 9);
});
