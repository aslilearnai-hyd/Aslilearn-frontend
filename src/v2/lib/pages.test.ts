import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABOVE, pageNow, wholePage, type Spot } from './pages.ts';

const book = (n: number, height: number): Spot[] => Array.from({ length: n }, (_, i) => ({ top: 8 + i * (height + 10), height }));
/** What the browser does: page n goes to the top, but never past the end. */
const goTo = (pages: Spot[], n: number, room: number) => { const end = pages.at(-1)!; return Math.max(0, Math.min(pages[n - 1].top - ABOVE, end.top + end.height + 8 - room)); };

test('Next goes page by page and comes back to the same place, for tall pages and for slides', () => {
  for (const height of [1400, 700, 300, 150]) {
    const pages = book(12, height), room = 700;
    for (let n = 1; n <= 12; n++) assert.equal(pageNow(pages, goTo(pages, n, room), room, n), n, `height ${height}, page ${n}`);
  }
});
test('scrolled by hand: the page at the top; at the end the last one', () => {
  const pages = book(12, 300);
  assert.equal(pageNow(pages, 0, 700), 1);
  assert.equal(pageNow(pages, 900, 700, 1), 3);
  assert.equal(pageNow(pages, goTo(pages, 12, 700), 700, 2), 12);
});
test('the whole page fits at the smallest size', () => {
  assert.equal(wholePage({ width: 1100, height: 660 }, 1.414), 0.41);
  assert.equal(wholePage({ width: 374, height: 700 }, 1.414), 1);
});
