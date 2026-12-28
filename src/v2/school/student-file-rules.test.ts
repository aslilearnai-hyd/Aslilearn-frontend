import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cellsOf } from '../lib/table-file.ts';
import { each } from './each.ts';
import type { Pupil } from './rules.ts';
import { classFor, look, type Look } from './student-file-rules.ts';

const classes = [{ id: '7e1', classNumber: '7', section: 'E1' }, { id: '8a', classNumber: '8', section: 'A' }, { id: '8b', classNumber: '8', section: 'B' }, { id: '10c', classNumber: '10', section: 'C' }];
const idOf = (n: string, s = '') => { const c = classFor(n, s, classes); return typeof c === 'string' ? c : c.id; };

test('the class is found however it is written, and never guessed', () => {
  assert.deepEqual([idOf('8', 'A'), idOf('Class 8', 'b'), idOf('8-B'), idOf('10 C'), idOf('7', 'E1'), idOf('7')], ['8a', '8b', '8b', '10c', '7e1', '7e1']);
  assert.match(idOf('8'), /not clear.*8A or 8B/); assert.match(idOf('9', 'A'), /no class 9A/); assert.match(idOf('7', 'A'), /no class 7A/); assert.match(idOf(''), /missing/);
});
const old = [{ _id: '1', fullName: 'Old', email: 'old@x.in' }, { _id: '2', fullName: 'Gone', email: 'gone@x.in', deletedAt: '2026-12-24' }] as Pupil[];
const file = (...lines: string[]) => look(cellsOf(['Name,Email,ClassNumber,Section,Phone,Password', ...lines].join('\n')), old, classes) as Look;
test('good lines are ready, each other line says why not', () => {
  const r = file('Asha,1724,8,A,,secret12', '"Rao, Ravi",r@x.in,8,B,98765 43210,secret12', ',x@x.in,8,A,,secret12', 'Old,old@x.in,8,A,,secret12', 'Gone,gone@x.in,8,A,,secret12',
    'Twice,1724,8,A,,secret12', 'Short,s@x.in,8,A,,abc', 'Phone,p@x.in,8,A,123,secret12', 'Nine,n@x.in,9,A,,secret12', 'Typo,t@gmail.con,8,A,,secret12', '');
  assert.deepEqual(r.ready.map((s) => [s.line, s.fullName, s.classId, s.phone, s.old]),
    [[2, 'Asha', '8a', '', undefined], [3, 'Rao, Ravi', '8b', '9876543210', undefined], [6, 'Gone', '8a', '', 'Gone']]);
  assert.deepEqual(r.wrong.map((w) => [w.line, /The name|already|twice|8 characters|10 digits|no class|The email/.exec(w.why)?.[0]]),
    [[4, 'The name'], [5, 'already'], [7, 'twice'], [8, '8 characters'], [9, '10 digits'], [10, 'no class'], [11, 'The email']]);
});
test('a file without the right columns, or without lines, is refused as a whole', () => {
  assert.match(look(cellsOf('Name,Phone\nA,1'), [], classes) as string, /email, classnumber, password/); assert.match(look(cellsOf('name,email,class,password'), [], classes) as string, /no students/);
});
test('11 can be two classes: nobody guesses, and a class 1 with section 1A is not class 11A', () => {
  const c = [{ id: 'x', classNumber: '1', section: '1' }, { id: 'y', classNumber: '11', section: 'A' }, { id: 'z', classNumber: '1', section: '1A' }];
  assert.match(classFor('11', '', c) as string, /11A or 11/); assert.equal((classFor('11', 'A', c) as { id: string }).id, 'y'); assert.equal((classFor('1', '1A', c) as { id: string }).id, 'z');
});
test('the email is the address, not the roll number beside it; a wrong email is told', () => {
  const r = look(cellsOf('rollno,name,email,class,password\n5,Asha,asha@x.in,8A,secret12\n6,Ben,ben@@x,8A,secret12'), [], classes) as Look;
  assert.deepEqual([r.ready[0].email, r.wrong.length], ['asha@x.in', 1]);
});
test('half a success is done, and said', async () => {
  const r = await each([1, 2], async (n) => (n === 2 ? { but: 'No class' } : { id: 1 }), { name: String }); assert.deepEqual([r.done, r.missed], [[1, 2], [{ name: '2', why: 'No class' }]]);
});
test('an empty email column falls back to the number of the school', () => {
  const r = look(cellsOf('name,email,studentid,class,password\nAsha,,77,8A,secret12'), [], classes) as Look; assert.equal(r.ready[0].email, '77@example.com');
});
const refuse = (status?: number) => Object.assign(new Error('No'), { status });
test('one after the other: a refusal is noted, no answer stops', async () => {
  const run = (bad: Record<number, unknown>, strict = false) => each([1, 2, 3], async (n) => { if (bad[n]) throw bad[n]; }, { name: String, strict });
  const a = await run({ 2: refuse(400) }); assert.deepEqual([a.done, a.missed, a.left], [[1, 3], [{ name: '2', why: 'No' }], []]);
  const b = await run({ 2: refuse() }); assert.deepEqual([b.done, b.missed.length, b.left], [[1], 1, [3]]);
  const c = await run({ 1: refuse(400) }, true); assert.deepEqual([c.done, c.left], [[], [2, 3]]);
  const d = await each([1, 2], async () => {}, { name: String, stop: () => true }); assert.deepEqual(d.left, [1, 2]);
});
