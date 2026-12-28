import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), PORTALS = ['student', 'platform', 'teacher', 'school', 'site'];
const files = readdirSync(HERE, { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f));
const read = (f: string) => readFileSync(join(HERE, f), 'utf8');
const folder = (f: string) => f.split('/')[0];

test('a portal takes nothing from another portal, and what all share takes nothing from a portal', () => {
  const wrong = files.filter((f) => f.includes('/')).flatMap((f) => [...read(f).matchAll(/(?:from|import) '(\.[^']+)'/g)]
    .map((m) => relative(HERE, join(HERE, dirname(f), m[1])).replaceAll('\\', '/'))
    .filter((to) => PORTALS.includes(folder(to)) && folder(to) !== folder(f)).map((to) => `${f} -> ${to}`));
  assert.deepEqual(wrong, []);
});

test('lines of the newer portals can be read: 160 signs at most', () => {
  const long = files.filter((f) => ['teacher', 'school', 'site'].includes(folder(f)) && !f.includes('.test.'))
    .flatMap((f) => read(f).split(/\r?\n/).flatMap((line, i) => (line.length > 160 ? [`${f}:${i + 1} ${line.length}`] : [])));
  assert.deepEqual(long, []);
});

test('no two files of one folder have the same name but for capitals or the ending: Windows takes them for one', () => {
  const names = files.map((f) => f.replace(/\.tsx?$/, '')), twice = names.filter((n, i) => names.findIndex((m) => m.toLowerCase() === n.toLowerCase()) !== i);
  assert.deepEqual(twice, []);
});

test('a page that uses a class of office.css loads it itself: else it looks right only when another page came first', () => {
  const css = readdirSync(HERE, { recursive: true, encoding: 'utf8' }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.css'));
  const classes = (f: string) => [...read(f).matchAll(/^\.([a-z-]+) \{/gm)].map((m) => m[1]), elsewhere = new Set(css.filter((f) => f !== 'shared/office.css').flatMap(classes));
  const own = new Set(classes('shared/office.css').filter((c) => !elsewhere.has(c)));
  const uses = (f: string) => [...read(f).matchAll(/className="([^"]+)"/g)].flatMap((m) => m[1].split(' ')).some((c) => own.has(c));
  const parts = (f: string, seen = new Set<string>()): Set<string> => {
    if (!seen.has(f)) { seen.add(f); for (const [, to] of read(f).matchAll(/(?:from|import) '(\.[^']+)'/g)) { const path = relative(HERE, join(HERE, dirname(f), to)).replaceAll('\\', '/');
      const file = [path, `${path}.tsx`, `${path}.ts`].find((p) => files.includes(p)); if (file) parts(file, seen); } }
    return seen;
  };
  const wrong = [...read('pages.ts').matchAll(/import\('\.\/([^']+)'\)/g)].map((m) => `${m[1]}.tsx`).filter((page) => { const all = [...parts(page)]; return all.some(uses) && !all.some((f) => read(f).includes('office.css')); });
  assert.deepEqual([...new Set(wrong)], []);
});
