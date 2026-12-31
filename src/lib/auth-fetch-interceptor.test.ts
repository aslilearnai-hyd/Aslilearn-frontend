import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildSync } from 'esbuild';

const API = 'https://api.test';
const code = buildSync({
  stdin: { contents: `export { installAuthFetchInterceptor } from '@/lib/auth-fetch-interceptor'; export { setAuthToken, getAuthToken } from '@/lib/auth-utils'; export { apiFetch } from '@/lib/api-config';`, resolveDir: fileURLToPath(new URL('../../', import.meta.url)) },
  bundle: true, write: false, format: 'iife', globalName: 'app', define: { 'import.meta.env.MODE': '"production"', 'import.meta.env.VITE_API_URL_PROD': `"${API}"`, 'import.meta.env.VITE_API_URL': '""' },
}).outputFiles[0].text;

type Call = { path: string; method: string; key: string | null; type: string | null };
/** A browser tab. `answer` plays the server; `calls` is what left the tab. */
function tab(answer: (c: Call) => [number, unknown?]) {
  const calls: Call[] = [], gone: string[] = [], store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 }; };
  const window: Record<string, unknown> = { location: { origin: 'https://www.test', replace: (to: string) => gone.push(to) }, sessionStorage: store(), localStorage: store(), Headers, Request, Response, URL, console, setTimeout, atob,
    fetch: async (input: string | Request, init: RequestInit = {}) => { const h = new Headers(init.headers ?? (input instanceof Request ? input.headers : undefined)), c = { path: new URL(input instanceof Request ? input.url : input).pathname, method: init.method ?? (input instanceof Request ? input.method : 'GET'), key: h.get('authorization'), type: h.get('content-type') }; calls.push(c); const [status, body] = answer(c); return new Response(JSON.stringify(body ?? {}), { status }); } };
  window.window = window;
  const all = vm.createContext(window); vm.runInContext(`${code}; app.installAuthFetchInterceptor(); this.app = app;`, all);
  return { calls, gone, app: window.app as { setAuthToken: (t: string) => void; getAuthToken: () => string | null; apiFetch: (p: string, o?: RequestInit) => Promise<Response> }, fetch: window.fetch as typeof fetch };
}
const KEY = 'a.b.c', ok = (): [number] => [200];

test('a read goes out plain after signing in, so the browser does not ask for permission first', async () => {
  const t = tab(ok); t.app.setAuthToken(KEY);
  await t.app.apiFetch('/api/student/exams');
  await t.fetch(`${API}/api/old`, { headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' } }); // the way of the old screens
  assert.deepEqual(t.calls.map((c) => [c.key, c.type]), [[null, null], [null, null]]);
});

test('reading and saving are the same person: the one of the cookie', async () => {
  const t = tab(ok); t.app.setAuthToken(KEY);
  await t.app.apiFetch('/api/x', { method: 'POST', body: '{}' });
  assert.deepEqual(t.calls, [{ path: '/api/x', method: 'POST', key: null, type: 'application/json' }]);
});

test('a browser that blocks the cookie: the key is used, and from then on at once', async () => {
  const t = tab((c) => [c.key ? 200 : 401]); t.app.setAuthToken(KEY);
  assert.equal((await t.app.apiFetch('/api/auth/me')).status, 200);
  assert.equal((await t.app.apiFetch('/api/b')).status, 200);
  assert.deepEqual(t.calls.map((c) => [c.path, c.key]), [['/api/auth/me', null], ['/api/auth/me', `Bearer ${KEY}`], ['/api/b', `Bearer ${KEY}`]]);
});

test('after 2 hours the key is renewed once for all calls, and they are asked again plain', async () => {
  let fresh = false; const t = tab((c) => (c.path === '/api/auth/refresh' ? ((fresh = true), [200, { token: 'd.e.f' }]) : [fresh ? 200 : 401]));
  t.app.setAuthToken(KEY);
  const answers = await Promise.all(['/api/a', '/api/b'].map((p) => t.app.apiFetch(p)));
  assert.deepEqual(answers.map((r) => r.status), [200, 200]);
  assert.equal(t.calls.filter((c) => c.path === '/api/auth/refresh').length, 1);
  assert.deepEqual(t.calls.slice(-2).map((c) => c.key), [null, null]);
  assert.deepEqual([t.app.getAuthToken(), t.gone.length], ['d.e.f', 0]);
});

test('signed out on the server: back to the sign-in page', async () => {
  const t = tab(() => [401]); t.app.setAuthToken(KEY);
  await t.app.apiFetch('/api/a');
  assert.deepEqual(t.gone, ['/signin']);
});

test('a wrong password is sent once', async () => {
  const t = tab(() => [401]); t.app.setAuthToken(KEY);
  await t.app.apiFetch('/api/auth/login', { method: 'POST', body: '{}' });
  assert.equal(t.calls.length, 1);
});

test('another website gets nothing changed', async () => {
  const t = tab(ok); t.app.setAuthToken(KEY);
  await t.fetch('https://other.test/file', { headers: { Authorization: 'Bearer x.y.z', 'Content-Type': 'text/plain' } });
  assert.deepEqual([t.calls[0].key, t.calls[0].type], ['Bearer x.y.z', 'text/plain']);
});
