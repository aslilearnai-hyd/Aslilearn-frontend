import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bySubject, counted, hardFirst, paperOf, review, share, trap, type Report, type Reply, type Stat } from './exam-review.ts';

const stat = (index: number, more: Partial<Stat> = {}): Stat => ({
  questionNumber: index + 1, index, questionId: `q${index}`, questionText: `Question ${index + 1}`, assertionText: '', reasonText: '', subject: 'science', chapter: 'Friction',
  questionType: 'mcq', options: ['Rough', 'Smooth', 'Wet'], correctAnswer: 'Rough', ...more,
});
const reply = (index: number, status: Reply['status'], selectedAnswer: unknown = null): Reply => ({ index, status, selectedAnswer });
const report = (name: string, questionBreakdown: Reply[], attempted = true): Report => ({
  studentId: name, name, attempted, percentage: 50, score: 4, totalMarks: 8, correctAnswers: 1, wrongAnswers: 1, unattempted: 0, totalQuestions: 2,
  completedAt: null, questionBreakdown,
});
const questions = [stat(0), stat(1, { questionType: 'integer', options: [], correctAnswer: '5' })];
const reports = [
  report('Asha', [reply(0, 'correct', 'Rough'), reply(1, 'wrong', '7')]), report('Ravi', [reply(0, 'wrong', 'Smooth'), reply(1, 'wrong', '7')]),
  report('Meera', [reply(0, 'wrong', 'Smooth'), reply(1, 'correct', '5')]), report('Om', [reply(0, 'wrong', 'Wet'), reply(1, 'not_answered')]),
  report('Zoya', [reply(0, 'not_answered'), reply(1, 'not_answered')], false),
];

test('who did not sit the exam is absent, and never "left out"', () => {
  const r = review({ questions, studentReports: reports });
  assert.deepEqual(r.absent.map((a) => a.name), ['Zoya']);
  assert.deepEqual(r.questions[1].left, ['Om']); assert.equal(r.sat.length, 4);
});
test('the most chosen wrong answer, with names', () => {
  const [one, two] = review({ questions, studentReports: reports }).questions;
  assert.deepEqual(trap(one), { text: 'Smooth', right: false, names: ['Ravi', 'Meera'] });
  assert.deepEqual(trap(two), { text: '7', right: false, names: ['Asha', 'Ravi'] }); assert.equal(two.picks.length, 2);
  assert.equal(trap(review({ questions: [stat(0)], studentReports: [report('Asha', [reply(0, 'correct', 'Rough')])] }).questions[0]), undefined);
});
test('hardest question first', () => {
  const all = review({ questions: [stat(0), stat(1, { questionId: 'x' })], studentReports: [report('A', [reply(0, 'correct', 'Rough'), reply(1, 'wrong', 'Wet')])] }).questions;
  assert.deepEqual(hardFirst(all).map((t) => t.n), [2, 1]); assert.equal(share(all[0]), 100);
  assert.equal(share(review({ questions, studentReports: [] }).questions[0]), 0);
});
test('the paper of one student, also when the server kept no line for a question', () => {
  const lines = paperOf(questions, report('Asha', [reply(0, 'wrong', 'Smooth')]));
  assert.equal(lines[0].yours, 'Smooth'); assert.equal(lines[0].status, 'wrong'); assert.equal(lines[1].status, 'left'); assert.equal(lines[1].yours, undefined);
});
test('only students this exam was for are missing in it; who wrote it counts as long as they are here', () => {
  const cls = (n: string) => ({ id: `c${n}`, classNumber: n }), people = [{ _id: 'wrote', cls: cls('8') }, { _id: 'missed', cls: cls('8') }, { _id: 'moved', cls: cls('9') },
    { _id: 'other', cls: cls('10') }, { _id: 'off', isActive: false, cls: cls('8') }, { _id: 'off-wrote', isActive: false, cls: cls('8') }, { _id: 'nowhere', cls: null }];
  const rows = [['wrote', true], ['missed', false], ['moved', true], ['other', false], ['off', false], ['off-wrote', true], ['nowhere', false], ['removed', true]]
    .map(([studentId, attempted]) => ({ studentId, attempted }) as { studentId: string; attempted: boolean });
  const who = (only?: string) => rows.filter(counted({ assignedClasses: ['8'] }, people, only)).map((r) => r.studentId);
  assert.deepEqual(who(), ['wrote', 'missed', 'moved', 'off-wrote']); assert.deepEqual(who('c9'), ['moved']);
});

test('the share of right answers in each subject, the weakest first', () => {
  const stats = [stat(0), stat(1, { subject: 'maths' }), stat(2, { subject: 'maths' })];
  const all = review({ questions: stats, studentReports: [report('Asha', [reply(0, 'correct'), reply(1, 'wrong'), reply(2, 'correct')]), report('Ben', [reply(0, 'correct'), reply(1, 'not_answered'), reply(2, 'wrong')])] }).questions;
  assert.deepEqual(bySubject(all), [{ name: 'maths', questions: 2, right: 25 }, { name: 'science', questions: 1, right: 100 }]);
});
