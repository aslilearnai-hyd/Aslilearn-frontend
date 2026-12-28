import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
type Colours = Record<string, string>;
const block = (css: string): Colours => Object.fromEntries([...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));

/** Every colour set a page can have: the shared colours, with those of the portal on top. */
const css = read('./tokens.css');
const root = block(css.match(/:root \{([\s\S]*?)\n\}/)![1]);
const portals: Record<string, Colours> = { student: root };
for (const [, name, body] of css.matchAll(/html\[data-portal="([\w-]+)"\] \{([^}]*)\}/g)) portals[name] = { ...root, ...block(body) };

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const check = (pairs: string[][], least: number) => {
  for (const [portal, set] of Object.entries(portals))
    for (const [front, back] of pairs) {
      const [a, b] = [front, back].map((name) => { assert.ok(set[name], `${portal}: --${name} is missing`); return light(set[name]); });
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(ratio >= least, `${portal}: ${front} on ${back} is ${ratio.toFixed(2)}, needs ${least}`);
    }
};

test('there are six colour sets, and each one changes the same colours', () => {
  assert.deepEqual(Object.keys(portals).sort(), ['admin', 'own-student', 'own-teacher', 'student', 'super-admin', 'teacher']);
  const own = [...css.matchAll(/html\[data-portal="[\w-]+"\] \{([^}]*)\}/g)].map((m) => Object.keys(block(m[1])).join());
  assert.equal(new Set(own).size, 1);
});
test('text is easy to read on its background, in every portal (at least 4.5)', () => check([
  ...['card', 'page', 'soft'].flatMap((back) => [['ink', back], ['ink-soft', back], ['main-text', back], ['bad-text', back]]),
  ['card', 'main'], ['card', 'main-deep'], ['card', 'dark'], ['on-dark', 'dark'], ['card', 'bad-text'],
  ['ok-text', 'ok-wash'], ['warn-text', 'warn-wash'], ['bad-text', 'bad-wash'], ['ok-text', 'card'], ['ok-text', 'page'], ['warn-text', 'card'],
  ...[1, 2, 3, 4].map((n) => [`tint-${n}-text`, `tint-${n}`]),
  ...['green', 'blue', 'teal', 'violet', 'orange', 'pink'].map((hue) => [`${hue}-text`, `${hue}-wash`]),
], 4.5));
test('field edges, bars, marks and the focus ring stand out, in every portal (at least 3)', () => check([
  ['edge', 'card'], ['edge', 'page'], ['ok', 'card'], ['ok', 'ok-wash'], ['warn', 'card'], ['bad', 'card'], ['bad', 'bad-wash'], ['main', 'soft'], ['main', 'page'], ['main', 'track'],
  ['focus', 'card'], ['focus', 'page'], ['focus', 'soft'], ['card', 'dark'],
], 3));
test('colours are written in tokens.css and nowhere else', () => {
  const files = ['../styles/', '../student/', '../shared/', '../kit/', '../frame/', '../auth/'].flatMap((dir) => readdirSync(new URL(dir, import.meta.url)).filter((f) => f.endsWith('.css') && f !== 'tokens.css').map((f) => dir + f));
  for (const file of files) assert.deepEqual(read(file).match(/#[0-9a-f]{3,8}\b/gi) ?? [], [], file);
});
