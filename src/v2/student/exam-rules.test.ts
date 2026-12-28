import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choices, chosen, isGiven, pick, type Question } from '../shared/question.ts';
import { spent } from '../lib/text.ts';
import { clock, examLists, examSubjects, examTitle, ofSubject, parts, passed, printOf, resumeFrom, standing, type Draft } from './exam-rules.ts';
import type { Exam } from '../shared/exam.ts';
import { examState, mustHandIn, nextTasks, type Result } from './rules.ts';

const now = new Date('2026-12-26T10:00:00Z');
const exam = (id: string, from: string, to: string, more: Partial<Exam> = {}): Exam => ({ _id: id, title: id, startDate: `2026-12-${from}T03:00:00Z`, endDate: `2026-12-${to}T15:00:00Z`, duration: 30, totalQuestions: 10, totalMarks: 40, maxAttempts: 1, ...more });
const result = (id: string, examId: string, at: string, percentage = 50, more: object = {}): Result => ({ _id: id, examId, examTitle: examId, percentage, obtainedMarks: percentage, totalMarks: 100, completedAt: `2026-12-${at}T05:00:00.000Z`, ...more });
const mcq: Question = { _id: 'q', questionText: '', questionType: 'mcq', marks: 4, options: [{ _id: 'a1', text: 'Water' }, { _id: 'a2', text: 'Air' }, { _id: 'a3', text: '$x^2$' }] };

test('an old practice exam of an individual account stays open, but is not a task for today', () => {
  const old = exam('old', '01', '02', { b2cPastPractice: true });
  assert.equal(examState(old, [], now), 'open');
  assert.equal(examState(exam('old', '01', '02'), [], now), 'over');
  assert.deepEqual(nextTasks({ open: [], exams: [old], results: [], quizzes: [], dailyDone: true }, now), []);
});
test('a started exam whose window is over is still there, to hand in what is saved', () => {
  assert.equal(examState(exam('x', '01', '26', { hasInProgressDraft: true, endDate: '2026-12-26T09:50:00Z' }), [], now), 'open');
  assert.equal(examState(exam('x', '01', '02', { hasInProgressDraft: true }), [result('r', 'x', '02')], now), 'done');
});

test('lists: started first, then what closes first; a second try stands in both lists', () => {
  const lists = examLists([exam('late', '20', '30'), exam('soon', '20', '27'), exam('begun', '20', '29', { hasInProgressDraft: true }), exam('two', '20', '31', { maxAttempts: 2 }), exam('next', '28', '29'), exam('empty', '20', '30', { questions: [] })],
    [result('r1', 'two', '21', 40), result('r2', 'gone', '10', 90)], [{ resultId: 'r1', examId: 'two', rank: 3, totalStudents: 9, percentile: 78 }], now);
  assert.deepEqual(lists.open.map((e) => e._id), ['begun', 'soon', 'late', 'two']);
  assert.deepEqual(lists.coming.map((e) => e._id), ['next']);
  assert.deepEqual(lists.done.map((d) => [d.examId, d.again, d.rank?.rank]), [['two', true, 3], ['gone', false, undefined]]);
});
test('one exam counts once, with its best try', () => {
  const { done } = examLists([], [result('r1', 'x', '10', 40, { timeTaken: 1 }), result('r2', 'x', '12', 80), result('r3', 'y', '13', 60)], [], now);
  assert.equal(done.length, 2);
  assert.deepEqual(standing(done), { exams: 2, percent: 70, percentile: null });
  assert.equal(standing([]), null);
});
test('the word of the office is not shown', () => assert.equal(examTitle('B2C Maths  practice'), 'Maths practice'));

test('choices: words are the value; the same words twice, or none, need the id', () => {
  assert.deepEqual(choices(mcq).map((c) => c.value), ['Water', 'Air', '$x^2$']);
  assert.deepEqual(choices({ options: [{ _id: '1', text: 'A' }, { _id: '2', text: 'A' }, { _id: '3', text: '' }, 'B'] }).map((c) => c.value), ['1', '2', '3', 'B']);
});
test('a tap chooses one, or adds and takes away where many are right', () => {
  assert.equal(pick(mcq, 'Air', 'Water'), 'Water');
  const many = { questionType: 'multiple' as const };
  assert.deepEqual(pick(many, undefined, 'a'), ['a']);
  assert.deepEqual(pick(many, ['a'], 'b'), ['a', 'b']);
  assert.deepEqual(pick(many, ['a', 'b'], 'a'), ['b']);
  assert.ok(!isGiven([]) && !isGiven(' ') && !isGiven(undefined) && isGiven('0') && isGiven(['a']));
});
test('the options an answer means: words, id, letter, other spacing', () => {
  assert.deepEqual(chosen(mcq, 'air'), [1]);
  assert.deepEqual(chosen(mcq, 'a3'), [2]);
  assert.deepEqual(chosen(mcq, 'B'), [1]);
  assert.deepEqual(chosen(mcq, 'x ^2'), [2]);
  assert.deepEqual(chosen(mcq, ['Water', 'Air']), [0, 1]);
  assert.deepEqual(chosen(mcq, undefined), []);
});

test('clock and time spent', () => {
  assert.deepEqual([5, 65, 3665, -1, 59.4].map(clock), ['0:05', '1:05', '1:01:05', '0:00', '1:00']);
  assert.deepEqual([45, 60, 125, 4800, 3600].map(spent), ['45 s', '1 min', '2 min 5 s', '1 h 20 min', '1 h']);
  assert.deepEqual([1.01, 60, 4000].map(passed), [1.01, 60, 1]);
});
test('parts of a paper', () => {
  assert.deepEqual(parts([{ subject: 'maths' }, { subject: 'maths' }]), []);
  assert.deepEqual(parts([{ subject: 'maths' }, { subject: 'maths' }, { sectionHeading: 'Section B', subject: 'maths' }]), [{ name: 'Mathematics', from: 0, to: 1 }, { name: 'Section B', from: 2, to: 2 }]);
});

const draft = (at: string, answers: Draft['answers'], more: Partial<Draft> = {}): Draft => ({ examId: 'x', answers, flaggedQuestions: [], questionTimings: {}, currentQuestionIndex: 0, remainingSeconds: 9, durationSeconds: 99, lastSavedAt: `2026-12-${at}T00:00:00.000Z`, ...more });
test('go on from what this device could not save, when the server still stands where this device left it. No clock is read', () => {
  const server = draft('10', { q: 'a' }), base = server.lastSavedAt;
  for (const clock of ['01', '10', '30']) {
    const unsaved = draft(clock, { q: 'b' }, { base, unsaved: true, before: [] });
    assert.equal(resumeFrom(server, unsaved, []), unsaved);
    assert.equal(resumeFrom(server, { ...unsaved, unsaved: false }, []), server); // the server has all of it
    assert.equal(resumeFrom(draft('11', { q: 'c' }), unsaved, [])!.answers.q, 'c'); // gone on with on another device
    assert.equal(resumeFrom(null, unsaved, [result('r', 'x', '09')]), null); // that try is handed in
    assert.equal(resumeFrom(null, { ...unsaved, before: ['r'] }, [result('r', 'x', '09')])!.answers.q, 'b'); // the second try
    assert.equal(resumeFrom(null, unsaved, [result('r', 'other', '09')]), unsaved);
  }
});
test('a save arrived, but its answer was lost: the server stands on what this device sent', () => {
  const arrived = draft('11', { q: 'a' }, { remainingSeconds: 50 }), mine = draft('11', { q: 'a', r: 'b' }, { base: '2026-12-10T00:00:00.000Z', unsaved: true, before: [], sent: [printOf(arrived)] });
  assert.equal(resumeFrom(arrived, mine, []), mine);
});
test('what the old screens left on a device has no marks: the server wins, and without a server draft it counts only for a first try', () => {
  const old = draft('30', { q: 'b' }), server = draft('10', { q: 'a' });
  assert.equal(resumeFrom(server, old, []), server);
  assert.equal(resumeFrom(null, old, []), old);
  assert.equal(resumeFrom(null, old, [result('r', 'x', '09')]), null);
  assert.equal(resumeFrom(null, null, []), null);
});
test('a started exam can be handed in for a while after its end, then it is over', () => {
  const begun = (end: string, more: Partial<Exam> = {}): Exam => ({ ...exam('x', '01', '26', { hasInProgressDraft: true, duration: 45, ...more }), endDate: end });
  assert.equal(examState(begun('2026-12-26T09:20:00Z'), [], now), 'open');
  assert.equal(examState(begun('2026-12-26T09:10:00Z'), [], now), 'over');
  assert.equal(examState(begun('2026-12-26T09:20:00Z', { duration: 10 }), [], now), 'over'); // never less than half an hour
  assert.deepEqual(nextTasks({ open: [], exams: [begun('2026-12-02T09:10:00Z')], results: [], quizzes: [], dailyDone: true }, now), []);
  assert.equal(examState(begun('2026-12-02T09:10:00Z', { b2cPastPractice: true }), [], now), 'open');
});
test('only to be handed in: time over or no return left, but never for practice', () => {
  const e = (more: Partial<Exam>) => mustHandIn(exam('x', '01', '30', { hasInProgressDraft: true, ...more }), now);
  assert.equal(e({}), false);
  assert.equal(e({ resumeLimitReached: true }), true);
  assert.equal(e({ endDate: '2026-12-26T09:50:00Z' }), true);
  assert.equal(e({ endDate: '2026-12-26T09:50:00Z', b2cPastPractice: true }), false);
  assert.equal(e({ endDate: '2026-12-26T09:50:00Z', forceSubmitExam: false }), false); // the server says so for one exam
  assert.equal(e({ hasInProgressDraft: false, resumeLimitReached: true }), false);
});
test('no questions uploaded: not open and not a task', () => {
  const empty = exam('e', '20', '30', { totalQuestions: 30, questions: [] });
  assert.equal(examState(empty, [], now), 'empty');
  assert.deepEqual(examLists([empty], [], [], now).open, []);
  assert.deepEqual(nextTasks({ open: [], exams: [empty], results: [], quizzes: [], dailyDone: true }, now), []);
});
test('subjects: school names, also those of the questions', () => {
  const mixed = exam('m', '20', '30', { subject: 'maths', questions: [{ subject: 'maths' }, { subject: 'social_science' }] });
  assert.deepEqual(examSubjects([mixed]), [{ value: 'Mathematics', label: 'Mathematics' }, { value: 'Social Science', label: 'Social Science' }]);
  assert.ok(ofSubject(mixed, 'Social Science') && !ofSubject(mixed, 'Science'));
});
