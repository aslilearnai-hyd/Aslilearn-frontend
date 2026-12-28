import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answered, badges, chapters, offline, week, type FullResult } from './progress-rules.ts';

const subjects = [{ _id: 'm', name: 'Mathematics' }, { _id: 's', name: 'Science' }];
const line = (questionId: string, status: 'correct' | 'wrong' | 'not_answered', chapter = 'Friction', subject = 'science') => ({ questionId, status, chapter, subject });
const full = (completedAt: string, questionAnalytics: FullResult['questionAnalytics'], extra = {}): FullResult => ({ _id: completedAt, examId: 'e', examTitle: 'T', percentage: 0, obtainedMarks: 0, totalMarks: 0, completedAt, questionAnalytics, ...extra });

test('chapters: the last answer to a question counts, not every try', () => {
  const [c] = chapters([full('2026-12-01', [line('1', 'wrong'), line('2', 'wrong'), line('3', 'correct')]), full('2026-12-05', [line('1', 'correct'), line('2', 'correct'), line('3', 'correct')])], subjects);
  assert.deepEqual([c.id, c.name, c.list.map((x) => [x.name, x.right, x.all, x.level])], ['s', 'Science', [['Friction', 3, 3, 'strong']]]);
});
test('chapters: with fewer than three questions nothing is said; the weakest stands first', () => {
  const [c] = chapters([full('2026-12-01', [line('1', 'wrong', 'Few'), line('2', 'correct', 'Half'), line('3', 'correct', 'Half'), line('4', 'wrong', 'Half'), line('5', 'not_answered', 'Bad'), line('6', 'wrong', 'Bad'), line('7', 'wrong', 'Bad')])], subjects);
  assert.deepEqual(c.list.map((x) => [x.name, x.level]), [['Bad', 'help'], ['Half', 'again'], ['Few', 'few']]);
});
test('chapters: "General" is the word of the server for no chapter; one subject under two names is one', () => {
  const list = chapters([full('2026-12-01', [line('1', 'correct', 'General'), line('2', 'correct', 'Squares', 'maths'), line('3', 'correct', 'Squares', 'Mathematics')])], subjects);
  assert.deepEqual(list.map((s) => [s.name, s.list.length, s.list[0].all]), [['Mathematics', 1, 2]]);
});
test('offline test: subjects that were not on the paper are left out; marks can be below zero', () => {
  const sheet = { _id: 'a', percentage: -4, totalMarks: -2, correct: 3, wrong: 8, left: 9, finalRank: null, testRank: 7, physics: { r: 3, w: 8, l: 9, marks: -2 }, maths: { r: 0, w: 0, l: 0, marks: 0 } };
  const got = offline(sheet, { ...sheet, percentage: 10 });
  assert.deepEqual([got.percent, got.rank, got.change, got.subjects.map((s) => [s.name, s.percent])], [0, 7, -14, [['Physics', 15]]]);
  assert.equal(offline(sheet).change, undefined);
});
test('week: today takes the higher of server and this device; coming days have no number', () => {
  const days = [{ date: '2026-12-25', day: 'Fri', minutes: 40 }, { date: '2026-12-26', day: 'Sat', minutes: 5, isToday: true }, { date: '2026-12-27', day: 'Sun', minutes: 0, isFuture: true }];
  assert.deepEqual(week(days, 12).map((d) => [d.minutes, d.share]), [[40, 100], [12, 30], [null, 0]]);
  assert.deepEqual(week([{ date: 'x', day: 'Mon', minutes: 0 }], 0).map((d) => d.share), [0]); // no division by zero
});
test('answered: left out questions are not answered', () => {
  assert.deepEqual(answered([{ correctAnswers: 6, wrongAnswers: 2 }, { correctAnswers: 0, wrongAnswers: 2 }]), { all: 10, percent: 60 });
  assert.deepEqual(answered([]), { all: 0, percent: null });
});
test('badges say how far it is', () => {
  const list = badges({ exams: 0, quizzes: 1, days: 3, strong: 2 });
  assert.deepEqual(list.filter((b) => b.earned).map((b) => b.title), ['First quiz', '3 days in a row']);
  assert.equal(list.find((b) => b.title === '3 strong chapters')!.note, '2 of 3 so far');
});
