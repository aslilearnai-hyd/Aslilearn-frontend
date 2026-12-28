import assert from 'node:assert/strict';
import { test } from 'node:test';
import { portalColours } from './portal.ts';

test('each portal has its colours; people without a school have their own', () => {
  assert.equal(portalColours({ role: 'student' }), 'student');
  assert.equal(portalColours({ role: 'student', isIndividualAccount: true }), 'own-student');
  assert.equal(portalColours({ role: 'teacher', isIndividualAccount: true }), 'own-teacher');
  assert.equal(portalColours({ role: 'super-admin' }), 'super-admin');
});
test('a school student who pays alone keeps the colours of the school', () => {
  assert.equal(portalColours({ role: 'student', isIndividualAccount: false }), 'student');
});
