import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

/** Lists of three or more subjects that are no choice for anybody, with the reason. */
const ALLOWED: Record<string, string> = {
  'lab/KitPage.tsx': 'examples on the kit page',
  'platform/offline-rules.ts': 'columns of the OMR sheet',
  'platform/school-rules.ts': 'languages of a school',
  'site/demo-form.ts': 'the text of the demo form',
};
const WORD = /['"](maths?|mathematics|physics|chemistry|biology|science|social science|english|hindi|telugu)['"]/gi;

test('the pages keep no list of subjects of their own: the server has it', () => {
  const root = new URL('../', import.meta.url), files = readdirSync(root, { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));
  const found = files.filter((f) => [...readFileSync(new URL(f, root), 'utf8').matchAll(/\[[^[\]]{0,400}\]/g)]
    .some(([list]) => new Set((list.match(WORD) ?? []).map((w) => w.toLowerCase())).size >= 3));
  assert.deepEqual(found.sort(), Object.keys(ALLOWED).sort(), 'Use boardSubjects() from shared/board-subjects.ts');
});
