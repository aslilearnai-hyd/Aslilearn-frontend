import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loginEmail, mustPay, passwordError } from './rules.ts';

test('a student ID becomes an address, an address stays as typed', () => {
  assert.deepEqual(loginEmail(' 1724 '), { email: '1724@example.com' });
  assert.deepEqual(loginEmail('Meera@School.IN'), { email: 'meera@school.in' });
});
test('empty, broken and mistyped addresses get their own message', () => {
  const error = (t: string) => (loginEmail(t) as { error: string }).error;
  assert.match(error('  '), /Type your email/);
  assert.match(error('meera@school'), /not an email/);
  assert.match(error('meera sharma'), /not an email/);
  assert.match(error('meera@school.con'), /\.com/);
});
test('empty and short password', () => {
  assert.match(passwordError(''), /Type/);
  assert.match(passwordError('12345'), /at least 6/);
  assert.equal(passwordError('123456'), '');
});
test('only accounts that pay for themselves are sent to the plans page', () => {
  assert.equal(mustPay({ role: 'student', paymentRequired: true, isIndividualAccount: true }), true);
  assert.equal(mustPay({ role: 'teacher', paymentRequired: true, isSchoolManagedSubscription: true }), true);
  assert.equal(mustPay({ role: 'student', paymentRequired: true }), false);
  assert.equal(mustPay({ role: 'super-admin', paymentRequired: true, isIndividualAccount: true }), false);
});
