import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Teacher } from './rules';
import { lookTeachers, phoneOf, phoneOk } from './teacher-file-rules.ts';

const HEAD = ['name', 'email', 'password', 'phone', 'subjects', 'department'], SUBJECTS = [{ _id: 'm', title: 'Mathematics' }, { _id: 'p', title: 'Physics' }];
const here = [{ email: 'old@x.com' }] as Teacher[];
const read = (...rows: string[][]) => { const r = lookTeachers([HEAD, ...rows], here, SUBJECTS); assert.ok(typeof r !== 'string', String(r)); return r; };

test('subjects by either name, the department from the first one', () => {
  const [t] = read(['Asha', 'Asha@x.com', 'secret12', '+91 98765 43210', 'physics; MATHS', '']).ready;
  assert.deepEqual(t, { line: 2, fullName: 'Asha', email: 'asha@x.com', password: 'secret12', phone: '+919876543210', department: 'Physics', qualifications: '', subjects: ['p', 'm'] });
});
test('what the server would drop or refuse is said before', () => {
  const { ready, wrong } = read(['A', 'a@x.com', 'secret12', '9876543210', 'Magic, Alchemy', ''], ['B', 'old@x.com', 'secret12', '9876543210', 'Physics', ''],
    ['C', 'c@x.com', 'secret12', '12', 'Physics', ''], ['D', 'd@x.com', 'secret12', '9876543210', ' ; ', ''], ['E', 'nothing at all@', 'secret12', '9876543210', 'Physics', '']);
  assert.equal(ready.length, 0);
  assert.deepEqual(wrong.map((w) => w.why), ['Your school has no subject Magic, Alchemy.', 'Is in the school already.', 'The phone number needs 10 to 15 digits.', 'The subjects are missing.', 'The email is missing or not right.']);
});
test('a column that is missing', () => assert.match(String(lookTeachers([['name', 'email', 'password', 'phone'], ['A']], here, SUBJECTS)), /Missing: subjects/));
test('phone', () => { assert.ok(phoneOk('(040) 1234-5678')); assert.ok(!phoneOk('98765 4321x')); assert.equal(phoneOf(' +91 98'), '+9198'); });
