import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canMove, progress, promotion, type Step } from './promote-rules.ts';
import type { ClassRow } from './rules';

const cls = (id: string) => { const [, classNumber, section] = /^(Finished|\d+)(.*)$/.exec(id)!; return { id, classNumber, section, assignedSubjects: [], teachers: [] } as ClassRow; };
const words = (steps: Step[]) => steps.map((s) => `${s.id}>${s.to.classNumber}${s.to.section}`);
const all = (...ids: string[]) => { const c = ids.map(cls); return promotion(c, ids, 2027); };
/** Does the steps the way the server does: it refuses a name that is there. */
const play = (ids: string[], steps: Step[]) => { const now = new Map(ids.map((i) => [i, i])); for (const s of steps) { const to = `${s.to.classNumber}${s.to.section}`; assert.ok(![...now].some(([k, v]) => k !== s.id && v === to), `${to} is there`); now.set(s.id, to); } return [...now.values()]; };

test('the highest class goes first', () => assert.deepEqual(words(all('8A', '9A', '10A', '9B').steps), ['10A>11A', '9A>10A', '9B>10B', '8A>9A']));
test('class 12 of the second year: the old one steps aside', () => {
  const ids = ['12A', '12B', '11A', 'FinishedA', 'FinishedB', 'Finished26A'], { steps, stay } = all(...ids);
  assert.deepEqual(stay, []);
  assert.deepEqual(words(steps), ['FinishedA>Finished26', 'FinishedB>Finished26B', '12A>FinishedA', '12B>FinishedB', '11A>12A']);
  assert.equal(new Set(play(ids, steps)).size, ids.length);
});
test('a long section has no room for the year', () => assert.deepEqual(words(all('12E1', 'FinishedE1').steps), ['FinishedE1>Finished26', '12E1>FinishedE1']));
test('a class above that does not move holds the ones below', () => {
  const c = ['8A', '9A', '10A', '8B'].map(cls), r = promotion(c, ['8A', '9A', '8B'], 2027);
  assert.deepEqual(words(r.steps), ['8B>9B']);
  assert.deepEqual(r.stay.map((s) => `${s.cls.id}<${s.above.id}`), ['9A<10A', '8A<9A']);
});
test('no number, no section, already finished', () => { assert.ok(!canMove(cls('FinishedA'))); assert.ok(!canMove(cls('9'))); assert.ok(canMove(cls('9E1'))); });

test('after a stop only the rest is left to do, whatever the classes are called now', () => {
  const before = ['12A', '11A', '10A'].map(cls), { steps } = promotion(before, ['12A', '11A', '10A'], 2027);
  const now = before.map((c) => (c.id === '10A' ? c : { ...c, ...steps.find((s) => s.id === c.id)!.to }));
  assert.deepEqual([words(progress(steps, now).rest), progress(steps, now).moved.length], [['10A>11A'], 2]);
  assert.deepEqual(progress(steps, now.slice(0, 2)).rest, []);
});
