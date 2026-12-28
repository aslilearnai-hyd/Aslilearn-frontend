import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fits, isV2 } from './pages.ts';

test('an address with an id fits its pattern and nothing longer', () => {
  assert.ok(fits('/quiz/:id', '/quiz/42'));
  assert.ok(fits('/dashboard', '/dashboard/'));
  assert.ok(!fits('/quiz/:id', '/quiz/42/result'));
  assert.ok(!fits('/quiz/:id', '/quiz'));
});

test('new screens show only for portals that are switched on, and only for their own role', () => {
  assert.equal(isV2('/dashboard', 'student', ['student']), true);
  assert.equal(isV2('/dashboard', 'student', []), false);
  assert.equal(isV2('/dashboard', 'teacher', ['student', 'teacher']), false);
  assert.equal(isV2('/signin', undefined, ['login']), true);
  assert.equal(isV2('/signin', undefined, ['student']), false);
  assert.equal(isV2('/pricing', 'student', ['student', 'login']), false);
});
test('nobody signed in: a portal address opens the new app, which knows the way to sign in', () => {
  assert.equal(isV2('/dashboard', undefined, ['login', 'student']), true);
  assert.equal(isV2('/dashboard', undefined, ['student']), false);
  assert.equal(isV2('/teacher/dashboard', undefined, ['login', 'student']), false);
});
test('the plans page opens for every role once the new sign-in is on', () => {
  assert.equal(isV2('/auth/subscribe', 'teacher', ['login', 'student']), true);
  assert.equal(isV2('/auth/subscribe', undefined, ['login']), true);
  assert.equal(isV2('/auth/subscribe', 'student', ['student']), true);
  assert.equal(isV2('/auth/subscribe', 'teacher', ['student']), false);
});
test('the website has its own switch: signing in is live already and must not bring it along', () => {
  const live = ['login', 'student', 'super-admin', 'teacher', 'admin'];
  for (const role of [undefined, 'student', 'admin'] as const) {
    assert.equal(isV2('/', role, live), false);
    assert.equal(isV2('/', role, [...live, 'website']), true);
  }
  assert.equal(isV2('/signin', undefined, ['website']), false);
  for (const path of ['/features', '/platform', '/pricing', '/resources', '/about-us', '/faq', '/book-a-demo', '/contact', '/privacy-policy', '/terms-of-use']) {
    assert.equal(isV2(path, undefined, live), false, path);
    assert.equal(isV2(path, undefined, [...live, 'website']), true, path);
  }
  assert.equal(isV2('/privacy', undefined, [...live, 'website']), false); // the old app sends it on to /privacy-policy
});
