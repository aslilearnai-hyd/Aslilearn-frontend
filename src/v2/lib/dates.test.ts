import test from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, dueLabel } from './dates.ts';

const now = new Date(2026, 11, 25, 23, 30); // Fri 25 Dec, 23:30 on this device

test('a date saved as UTC midnight stays on the day the teacher picked (B-15)', () => {
  assert.equal(dayKey('2026-12-18T00:00:00.000Z'), '2026-12-18');
  assert.equal(dayKey('2026-12-18T00:00:00Z'), '2026-12-18');
  assert.equal(dayKey('2026-12-18'), '2026-12-18');
});
test('a real moment is shown on the local day', () => {
  assert.equal(dayKey(new Date(2026, 11, 25, 23, 59)), '2026-12-25');
  assert.equal(dayKey(new Date(2026, 0, 5, 0, 1).toISOString()), '2026-01-05');
});
test('due labels', () => {
  assert.deepEqual(dueLabel('2026-12-24', now), { text: 'Overdue, 24 Dec', tone: 'bad' });
  assert.deepEqual(dueLabel('2026-12-25T00:00:00.000Z', now), { text: 'Due today', tone: 'bad' });
  assert.deepEqual(dueLabel('2026-12-26', now), { text: 'Due tomorrow', tone: 'warn' });
  assert.deepEqual(dueLabel('2027-01-01', now), { text: 'Due Fri, 1 Jan', tone: 'info' });
});
