import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './access.ts';

test('a school can switch a page off; no list means everything is on', () => {
  assert.equal(open({ feature: 'Exams' }, {}), true);
  assert.equal(open({ feature: 'Exams' }, { portalFeatures: [] }), true);
  assert.equal(open({ feature: 'Exams' }, { portalFeatures: ['Dashboard'] }), false);
  assert.deepEqual(['My Students', 'Calendar'].map((f) => open({ feature: ['My Students', 'Reports'] }, { portalFeatures: [f] })), [true, false]); // either opens it
  assert.equal(open({}, { portalFeatures: ['Dashboard'] }), true);
});
test('people without a school do not see school pages, and their list is not a school list', () => {
  assert.equal(open({ school: true }, { isIndividualAccount: true }), false);
  assert.equal(open({ feature: 'Exams' }, { isIndividualAccount: true, portalFeatures: ['Dashboard'] }), true);
});
test('Vidya switched off hides Vidya even when the page itself is allowed', () => {
  assert.equal(open({ feature: 'Vidya AI' }, { vidyaEnabled: false, portalFeatures: ['Vidya AI'] }), false);
});
