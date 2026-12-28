import assert from 'node:assert/strict';
import { test } from 'node:test';
import { before, canAskAgain, classChoices, classLabel, plansFor, priceOf, recommended, tracksFor } from './rules.ts';

const month = (amountInr: number) => ({ amountInr, period: 'month' as const, label: 'x' }), year = (amountInr: number) => ({ amountInr, period: 'year' as const, label: 'x' });
const prices = { board: { month: month(99), year: year(999) }, both: { month: null, year: year(5187) } };

test('one class, however it is written', () => {
  assert.deepEqual(['8', 'Class 8', 'Class 8A', 'class 10', undefined, '', 'Unassigned', '3'].map(classLabel), ['Class 8', 'Class 8', 'Class 8', 'Class 10', '', '', '', '']);
});
test('class 6 to 10 is offered, and the own class 11 or 12', () => {
  assert.equal(classChoices('Class 8').length, 5);
  assert.equal(classChoices('Class 11').at(-1), 'Class 11');
});
test('IIT only where there are books for the class', () => {
  assert.deepEqual(plansFor(prices, 'Class 8'), ['board', 'both']);
  assert.deepEqual(plansFor(prices, 'Class 11'), ['board']);
  assert.deepEqual(plansFor({ board: prices.board, both: { month: null, year: null } }, 'Class 8'), ['board']);
  assert.deepEqual(plansFor({}, ''), []);
});
test('tracks: all without a class, else those of the class; the recommended one is among them', () => {
  assert.equal(tracksFor('').length, 3);
  assert.deepEqual(tracksFor('Class 6').map((t) => t.code), ['ALPHA', 'BETA']);
  for (const c of classChoices('')) assert.ok(tracksFor(c).some((t) => t.code === recommended(c)), c);
  assert.equal(recommended('Class 11'), '');
});
test('a plan sold only by the year shows its yearly price', () => {
  assert.equal(priceOf(prices.both, 'month')?.amountInr, 5187);
  assert.equal(priceOf(prices.board, 'month')?.amountInr, 99);
  assert.equal(priceOf(undefined, 'month'), null);
});
test('the price without the discount: one answer for the switch and the bill', () => {
  assert.equal(before(prices.board, 'year'), 1188);
  assert.equal(before(prices.board, 'month'), 0);
  assert.equal(before({ month: month(10), year: year(500) }, 'year'), 0);
  assert.equal(before(prices.both, 'year'), 0);
  assert.equal(before({ month: month(99), year: { ...year(900), listPriceInr: 1000 } }, 'year'), 1000);
});
test('a payment that was not confirmed: which answers are worth another try', () => {
  assert.ok(canAskAgain(0));
  assert.ok(canAskAgain(500));
  assert.ok(canAskAgain(409)); // the server says "already used" also when two tabs ask at the same moment
  assert.ok(!canAskAgain(400));
});
