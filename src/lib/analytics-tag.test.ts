import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

/** The Analytics script keeps a slow phone busy for up to a second, so it must not come before the page. */
test('Google Analytics is loaded once, after the page, and no page is lost', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /<script[^>]+src="https:\/\/www\.googletagmanager/);
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((c) => c.includes('googletagmanager'));
  assert.ok(code);
  const added: { src?: string; onload?: () => void }[] = [], onLoad: (() => void)[] = [], later: (() => void)[] = [];
  const window = { addEventListener: (name: string, run: () => void) => { assert.equal(name, 'load'); onLoad.push(run); } } as { dataLayer?: ArrayLike<unknown>[] } & Record<string, unknown>;
  const all = vm.createContext(Object.assign(window, { window, Date, location: { href: 'https://x/' }, setTimeout: (run: () => void) => later.push(run), document: { createElement: () => ({}), head: { append: (s: object) => added.push(s) } } }));
  vm.runInContext(code!, all);
  assert.deepEqual([added.length, Array.from(window.dataLayer!, (a) => a[0])], [0, ['js', 'config', 'event']]);
  const views = () => Array.from(window.dataLayer!, (a) => Array.from(a as ArrayLike<unknown>)).filter((a) => a[1] === 'page_view').map((a) => (a[2] as { page_location?: string }).page_location);
  assert.deepEqual(views(), ['https://x/']);
  onLoad.forEach((run) => run());
  assert.equal(added.length, 0);
  later.forEach((run) => run());
  assert.deepEqual(added.map((s) => s.src), ['https://www.googletagmanager.com/gtag/js?id=G-ZCHZGZ3DF7']);
  added[0].onload!();
  assert.deepEqual(views(), ['https://x/'], 'still on the first page: counted once');
  vm.runInContext("location.href = 'https://x/pricing'", all);
  added[0].onload!();
  assert.deepEqual(views(), ['https://x/', 'https://x/pricing'], 'the visitor went on before the script was there');
});
