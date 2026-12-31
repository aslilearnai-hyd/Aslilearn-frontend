import test from 'node:test';
import assert from 'node:assert/strict';

import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

// Bundled as the website is, or the build settings (import.meta.env) are missing
const code = buildSync({
  stdin: { contents: `export { keep, kept } from './kept'; export { clearAuthData, setUser } from '@/lib/auth-utils';`, resolveDir: fileURLToPath(new URL('.', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', tsconfig: fileURLToPath(new URL('../../../tsconfig.json', import.meta.url)), define: { 'import.meta.env': '{}' },
}).outputFiles[0].text;
/** Like the browser: what is stored are its own keys, the methods are not. */
const box = () => Object.create({
  getItem(k: string) { return Object.hasOwn(this, k) ? (this as unknown as Record<string, string>)[k] : null; },
  setItem(k: string, v: string) { (this as unknown as Record<string, string>)[k] = String(v); },
  removeItem(k: string) { delete (this as unknown as Record<string, string>)[k]; },
}) as Storage;
Object.assign(globalThis, { sessionStorage: box(), localStorage: box(), window: globalThis });
const made = { exports: {} as { keep: (p: string, d: unknown) => void; kept: (p: string) => unknown; clearAuthData: () => void; setUser: (u: unknown) => void } };
new Function('module', 'exports', code)(made, made.exports);
const { keep, kept, clearAuthData, setUser } = made.exports;
const LIST = '/api/teacher/classes', data = { data: [{ _id: '1', classNumber: '8' }] };

test('a list comes back for the same person and the same address only', () => {
  setUser({ _id: 'a' });
  keep(LIST, data); keep(`${LIST}?x=1`, { data: [] });
  assert.deepEqual([kept(LIST), kept(`${LIST}?x=1`), kept(`${LIST}?x=2`)], [data, { data: [] }, undefined]);
  setUser({ _id: 'b' });
  assert.equal(kept(LIST), undefined);
});

test('results, finished lessons, the exams of a student and lists with forms stay out', () => {
  setUser({ _id: 'a' });
  for (const path of ['/api/student/exam-results?lite=1', '/api/student/learning-progress', '/api/student/exams', '/api/student/exams/42', '/api/admin/users', '/api/admin/teachers', '/api/super-admin/exams', '/api/super-admin/admins?counts=1', '/api/auth/me']) {
    keep(path, data);
    assert.equal(kept(path), undefined, path);
  }
});

test('an exam paper never stays on the device', () => {
  setUser({ _id: 'a' });
  keep('/api/admin/exams/viewable', { data: [{ title: 'T', questions: [{ _id: '1' }] }] });
  assert.ok(kept('/api/admin/exams/viewable'));
  keep('/api/admin/exams/viewable', { data: [{ title: 'T', questions: [{ questionText: 'secret' }] }] });
  assert.equal(kept('/api/admin/exams/viewable'), undefined);
});

test('gone after half an hour, and all of it at sign out', (t) => {
  setUser({ _id: 'a' });
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  keep(LIST, data);
  t.mock.timers.setTime(1e12 + 29 * 60_000); assert.deepEqual(kept(LIST), data);
  t.mock.timers.setTime(1e12 + 31 * 60_000); assert.equal(kept(LIST), undefined);
  keep(LIST, data); keep('/api/teacher/exams', data);
  clearAuthData();
  assert.deepEqual(Object.keys(sessionStorage).filter((k) => k.startsWith('v2-list:')), []);
});
