import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evenColumns, fitting, fittingWithPeek, listColumns } from './grid.ts';

test('every line is full; when that is not possible the answer is 0', () => {
  assert.deepEqual([[4, 9], [4, 4], [4, 3], [4, 1], [6, 5], [8, 5], [12, 5]].map(([n, fit]) => evenColumns(n, fit)), [4, 4, 2, 0, 3, 4, 4]);
  assert.deepEqual([[5, 5], [5, 4], [3, 2], [7, 6], [1, 1], [1, 9]].map(([n, fit]) => evenColumns(n, fit)), [5, 0, 0, 0, 1, 1]);
});
test('a list never becomes one wide strip where more fit', () => {
  assert.deepEqual([[5, 4], [7, 4], [11, 2], [5, 5], [3, 2], [13, 4], [1, 4], [2, 4], [9, 1]].map(([n, fit]) => listColumns(n, fit)), [3, 4, 2, 5, 2, 3, 1, 2, 1]);
});
test('how many fit; a line that slides keeps room for the edge of the next card', () => {
  assert.deepEqual([fitting(340, 160, 20), fitting(339, 160, 20), fitting(100, 160, 20)], [2, 1, 1]);
  assert.deepEqual([fittingWithPeek(340, 160, 20), fittingWithPeek(400, 160, 20), fittingWithPeek(100, 160, 20)], [1, 2, 1]);
});
