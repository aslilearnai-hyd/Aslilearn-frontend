import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chosenTries, placeOf, triesOf, type Result } from './tries-rules.ts';

const row = (id: string, who: string, marks: number, at: string, more = {}): Result => ({ _id: id, userId: { _id: who, fullName: who }, obtainedMarks: marks, totalMarks: 10, percentage: 1, completedAt: at, ...more });
const pupils = [{ _id: 'a', assignedClass: '8A' }, { _id: 'b', assignedClass: '8B' }];
const all = triesOf([row('1', 'a', 5, '2026-12-01T10:00:00'), row('2', 'a', 8, '2026-12-03T23:30:00'), row('3', 'b', 8, '2026-12-02T10:00:00'), row('4', 'gone', 10, '2026-12-02T10:00:00'), { ...row('5', 'x', 9, '2026-12-02T10:00:00'), userId: null }], pupils);
const ids = (o: Partial<Parameters<typeof chosenTries>[1]>) => chosenTries(all, { cls: '', which: 'best', from: '', to: '', ...o }).map((t) => t._id).join();

test('removed students are not in it, and the percent is that of the marks', () => { assert.equal(all.length, 3); assert.equal(all.find((t) => t._id === '2')!.percent, 80); assert.equal(all.find((t) => t._id === '2')!.attemptNumber, 2); });
test('the best try, all, or the second', () => { assert.equal(ids({}), '3,2'); assert.equal(ids({ which: 'all' }), '3,2,1'); assert.equal(ids({ which: '2' }), '2'); assert.equal(ids({ cls: '8A' }), '2'); });
test('the last day counts to its end', () => { assert.equal(ids({ to: '2026-12-03', which: 'all' }), '3,2,1'); assert.equal(ids({ from: '2026-12-03' }), '2'); assert.equal(ids({ to: '2026-12-01' }), '1'); });
test('equal marks share a place', () => { const rows = chosenTries(all, { cls: '', which: 'all', from: '', to: '' }); assert.deepEqual(rows.map((t) => placeOf(rows, t)), [1, 1, 3]); });
