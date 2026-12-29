import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cellsOf, tableOf } from '../lib/table-file.ts';
import type { Teacher } from './rules';
import { lookTeachers, phoneOf, phoneOk } from './teacher-file-rules.ts';

const HEAD = ['name', 'email', 'password', 'phone', 'subjects', 'department'], SUBJECTS = [{ _id: 'm', title: 'Mathematics' }, { _id: 'p', title: 'Physics' }];
const here = [{ email: 'old@x.com' }] as Teacher[];
const read = (...rows: string[][]) => { const r = lookTeachers([HEAD, ...rows], here, SUBJECTS); assert.ok(typeof r !== 'string', String(r)); return r; };

test('subjects by either name, the department from the first one', () => {
  const [t] = read(['Asha', 'Asha@x.com', 'secret12', '+91 98765 43210', 'physics; MATHS', '']).ready;
  assert.deepEqual(t, { line: 2, fullName: 'Asha', email: 'asha@x.com', password: 'secret12', phone: '+919876543210', department: 'Physics', qualifications: '', subjects: ['p', 'm'] });
});
test('what the server would drop or refuse is said before', () => {
  const { ready, wrong } = read(['A', 'a@x.com', 'secret12', '9876543210', 'Magic, Alchemy', ''], ['B', 'old@x.com', 'secret12', '9876543210', 'Physics', ''],
    ['C', 'c@x.com', 'secret12', '12', 'Physics', ''], ['D', 'd@x.com', 'secret12', '9876543210', ' ; ', ''], ['E', 'nothing at all@', 'secret12', '9876543210', 'Physics', '']);
  assert.equal(ready.length, 0);
  assert.deepEqual(wrong.map((w) => w.why), ['Your school has no subject Magic, Alchemy.', 'Is in the school already.', 'The phone number needs 10 to 15 digits.', 'The subjects are missing.', 'The email is missing or not right.']);
});
test('a column that is missing', () => assert.match(String(lookTeachers([['name', 'email', 'password', 'phone'], ['A']], here, SUBJECTS)), /Missing: subjects/));
test('phone', () => { assert.ok(phoneOk('(040) 1234-5678')); assert.ok(!phoneOk('98765 4321x')); assert.equal(phoneOf(' +91 98'), '+9198'); });
test('a teacher without a phone number: an empty place or no such column', () => {
  const [t] = read(['Asha', 'asha@x.com', 'secret12', '', 'Physics', '']).ready;
  assert.equal(t.phone, '');
  const r = lookTeachers([['name', 'email', 'password', 'subjects'], ['Asha', 'asha@x.com', 'secret12', 'Physics']], here, SUBJECTS);
  assert.ok(typeof r !== 'string', String(r)); assert.equal(r.ready[0].phone, '');
  assert.ok(!phoneOk('N/A')); assert.ok(!phoneOk('12')); assert.equal(phoneOf(' + '), '');
});
const THREE = ['Mathematics', 'Physics', 'Chemistry'];
const file = (text: string, titles = THREE) => { const r = lookTeachers(cellsOf(text), here, titles.map((title) => ({ _id: title, title }))); assert.ok(typeof r !== 'string', String(r)); return r; };
test('all subjects between commas are kept, with quotes or without, wherever the column stands', () => {
  const last = 'name,email,password,phone,subjects\nA,a@x.com,secret12,,', middle = 'name,email,password,subjects,phone\nA,a@x.com,secret12,';
  for (const text of [`${last}"maths, physics, chemistry"`, `${last}maths, physics, chemistry`, `${last}maths, physics, chemistry,,`, `${middle}maths, physics, chemistry,9876543210`,
    'name,email,password,phone,subjects,,\nA,a@x.com,secret12,,maths,physics,chemistry']) {
    assert.deepEqual(file(text).ready.map((t) => t.subjects), [THREE], text);
  }
  assert.equal(file(`${middle}maths, physics,9876543210`).ready[0].phone, '9876543210');
});
test('several departments and qualifications: kept with quotes or ";", and without them it is said, not guessed at', () => {
  const head = 'name,email,password,department,qualifications,subjects\nA,a@x.com,secret12,', of = (end: string) => file(head + end);
  for (const end of ['"Science, Maths","M.Sc., B.Ed.","maths, physics"', 'Science; Maths,M.Sc.; B.Ed.,maths; physics']) {
    const [t] = of(end).ready;
    assert.deepEqual([t.department, t.qualifications, t.subjects].map((x) => String(x).replaceAll(';', ',')), ['Science, Maths', 'M.Sc., B.Ed.', 'Mathematics,Physics']);
  }
  for (const end of ['Science, Maths,,physics', 'Science,M.Sc., B.Ed.,physics', 'Science, Maths,M.Sc., B.Ed.,maths, physics']) {
    const r = of(end); assert.equal(r.ready.length, 0, end); assert.match(r.wrong[0].why, /more commas than columns.*quotes.*;/, end);
  }
  assert.equal(of('Science,M.Sc.,maths, alchemy').wrong[0].why, 'Your school has no subject alchemy.');
});
test('a subject the school has only for IIT: the plain name is enough', () => {
  const line = 'name,email,password,subjects\nA,a@x.com,secret12,"maths, physics"';
  assert.deepEqual(file(line, ['Mathematics', 'Mathematics IIT Alpha', 'Physics IIT Alpha']).ready[0].subjects, ['Mathematics', 'Mathematics IIT Alpha', 'Physics IIT Alpha']);
  assert.deepEqual(file(line, ['Mathematics', 'Physics IIT Alpha', 'Physics IIT Beta']).ready[0].subjects, ['Mathematics', 'Physics IIT Alpha', 'Physics IIT Beta']);
});
test('department and qualifications are not needed; what is written is kept, also under "Dept"', () => {
  const [a, b] = file('name,email,password,Dept,Qualification,subjects\nA,a@x.com,secret12,,,Physics\nB,b@x.com,secret12,Science,B.Sc,Physics').ready;
  assert.deepEqual([a.department, a.qualifications, b.department, b.qualifications], ['Physics', '', 'Science', 'B.Sc']);
});
test('subjects without quotes: empty columns after them still count, and an empty first line does not', () => {
  for (const text of ['name,email,password,phone,subjects,department,qualifications\nA,a@x.com,secret12,,maths, physics, chemistry,,',
    'name,email,password,subjects,phone\nA,a@x.com,secret12,maths, physics, chemistry,', '\nname,email,password,subjects\nA,a@x.com,secret12,maths, physics, chemistry']) {
    const [t] = file(text).ready;
    assert.deepEqual([t?.subjects, t?.qualifications, t?.phone], [THREE, '', ''], text);
  }
});
test('an Excel file: empty cells to the right of a line are no more subjects', async () => {
  const { default: Excel } = await import('exceljs'), book = new Excel.Workbook(), sheet = book.addWorksheet('a');
  sheet.addRow(['name', 'email', 'password', 'subjects', 'department']);
  sheet.addRow(['A', 'a@x.com', 'secret12', 'maths, physics', 'Science']).getCell(9).font = { bold: true };
  const table = await tableOf(new File([await book.xlsx.writeBuffer()], 'a.xlsx')), r = lookTeachers(table, here, THREE.map((title) => ({ _id: title, title })));
  assert.ok(typeof r !== 'string');
  assert.deepEqual([r.ready[0]?.subjects, r.ready[0]?.department], [['Mathematics', 'Physics'], 'Science']);
});

test('a subject alone means all of it: the normal one and every track. A track next to it means that one', () => {
  const titles = ['Mathematics', 'Physics', 'Mathematics IIT Alpha', 'Mathematics IIT Beta', 'Physics IIT Beta', 'Biology IIT Alpha', 'Biology IIT Beta'];
  const list = titles.map((title) => ({ _id: title, title }));
  const read = (typed: string, from = list) => {
    const r = lookTeachers([['name', 'email', 'password', 'subjects'], ['A', 'a@t.in', 'Abcd1234!', typed]], [], from);
    return typeof r === 'string' ? r : r.ready[0]?.subjects.join(', ') ?? r.wrong[0].why;
  };
  assert.equal(read('maths'), 'Mathematics, Mathematics IIT Alpha, Mathematics IIT Beta');
  for (const typed of ['maths beta', 'Maths IIT Beta', 'mathematics - BETA', 'IIT maths beta', 'math_beta', 'Mathematics IIT Beta'])
    assert.equal(read(typed), 'Mathematics IIT Beta', typed);
  assert.equal(read('maths alpha, physics beta, maths'), 'Mathematics IIT Alpha, Physics IIT Beta, Mathematics, Mathematics IIT Beta');
  assert.equal(read('physics alpha'), 'Your school has no subject physics alpha.');
  assert.equal(read('maths iit'), 'Mathematics IIT Alpha, Mathematics IIT Beta');
  assert.equal(read('physics iit'), 'Physics IIT Beta');
  assert.equal(read('biology'), 'Biology IIT Alpha, Biology IIT Beta');
  assert.equal(read('maths iit', [...list, { _id: 'Mathematics IIT', title: 'Mathematics IIT' }]), 'Mathematics IIT Alpha, Mathematics IIT Beta, Mathematics IIT');
});
