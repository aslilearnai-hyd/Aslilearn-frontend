import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultSchoolRoleAccess } from '../../lib/school-role-access.ts';
import type { School } from './data';
import { bodyOf, find, formOf, mistakes, stateName } from './school-rules.ts';

const old: School = { id: '1', name: 'Asha', email: 'a@s.com', schoolName: 'Green Valley', board: 'ASLI_EXCLUSIVE_SCHOOLS', curriculumBoard: 'SSC', state: 'TS', phone: '+91 98-000', iitCategories: ['ALPHA'], schoolDetails: { city: 'Nizāmabad', district: 'N', classesFrom: '6', classesTo: '7' } };
const good = { ...formOf(), schoolName: 'Green Valley', city: 'Guntur', district: 'Guntur', state: 'Andhra Pradesh', name: 'Asha', email: 'a@s.com', password: 'secret1' };

test('an old school opens with its board, its state in words and its tracks in every class', () => {
  const f = formOf(old);
  assert.deepEqual([f.board, f.state, f.exclusive, f.tracks], ['SSC', 'Telangana', true, { 6: ['ALPHA'], 7: ['ALPHA'] }]);
  assert.equal(stateName('nowhere'), '');
});
test('a new school: what must be written', () => {
  assert.deepEqual(Object.keys(mistakes(formOf(), true, [])), ['schoolName', 'city', 'district', 'state', 'name', 'email', 'password']);
  assert.deepEqual(mistakes(good, true, ['b@s.com']), {});
  assert.deepEqual(Object.keys(mistakes({ ...good, email: 'B@S.com', phone: '123', pin: '012345', classesFrom: '9', classesTo: '6' }, true, ['b@s.com'])), ['pin', 'classesTo', 'email', 'phone']);
});
test('a changed school needs no password, but a typed one must be good', () => {
  assert.deepEqual(mistakes({ ...good, password: '' }, false, []), {});
  assert.deepEqual(Object.keys(mistakes({ ...good, password: 'abc' }, false, [])), ['password']);
});
test('what is sent: only classes the school has, no empty password, no tracks without Asli Prep', () => {
  const f = { ...good, password: '', exclusive: true, classesFrom: '6', classesTo: '7', tracks: { 6: ['ALPHA'], 7: ['BETA', 'ALPHA'], 9: ['GAMMA'] } };
  const b = bodyOf(f, defaultSchoolRoleAccess());
  assert.deepEqual([b.iitCategories, b.iitCategoriesByClass, 'password' in b], [['ALPHA', 'BETA'], { 6: ['ALPHA'], 7: ['BETA', 'ALPHA'] }, false]);
  assert.deepEqual(bodyOf({ ...f, exclusive: false }, defaultSchoolRoleAccess()).iitCategoriesByClass, {});
});
test('search: every word, in any order, with or without accents', () => {
  const names = (typed: string) => find([old], typed, (c) => (c === 'SSC' ? 'State board' : '')).length;
  assert.deepEqual(['valley green', 'nizamabad', 'state board', 'green guntur'].map(names), [1, 1, 1, 0]);
});
test('a new school gets the IIT books, a saved one keeps what it has', () => {
  assert.equal(formOf().exclusive, true);
  assert.equal(formOf({ id: '1', name: 'A', email: 'a@x.com', isAsliPrepExclusive: false } as unknown as Parameters<typeof formOf>[0]).exclusive, false);
});
