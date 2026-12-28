import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, dueLabel } from '../lib/dates.ts';
import { studyTime } from '../lib/text.ts';
import { lessonsBySubject, type Content } from '../shared/lesson.ts';
import type { Exam } from '../shared/exam.ts';
import { calendarEvents, dueSoon, efficiency, examState, finishedLessons, homework, isOld, nextTasks, overall, progressToSave, quizList, quizWeek, studentNews, subjectProgress, type Handed, type Result } from './rules.ts';

const now = new Date(2026, 11, 25, 10);
const subjects = [{ _id: 'm', name: 'Mathematics', contentCount: 10 }, { _id: 's', name: 'Science', contentCount: 4 }];
const result = (score: Result['subjectWiseScore']) => ({ _id: 'r', examId: 'e', examTitle: 'T', percentage: 0, obtainedMarks: 0, totalMarks: 0, completedAt: '', subjectWiseScore: score });
const NOTHING = finishedLessons([], []);
const hw = (id: string, deadline?: string): Content => ({ _id: id, title: id, type: 'Homework', deadline });

const item = (id: string, subject = 'Mathematics', type = 'Video'): Content => ({ _id: id, title: id, type, subject: { _id: subject, name: subject } });
const many = (n: number, subject: string) => Array.from({ length: n }, (_, i) => item(`${subject[0]}${i + 1}`, subject));
const saved = (id: string, completed: boolean) => ({ completed, contentId: { _id: id } });

test('finished lessons: the server decides per lesson, this browser only fills in what the server does not know', () => {
  assert.deepEqual([...finishedLessons([saved('a', true), saved('b', false)], ['b', 'c']).done].sort(), ['a', 'c']); // b was unticked on another device
  assert.deepEqual([...finishedLessons([{ completed: true, contentId: null }], []).done], []); // the lesson was deleted
});
test('finished lessons: a second device without any memory gives the same answer', () => {
  const records = [saved('M1', true), saved('M2', true)], lessons = many(10, 'Mathematics');
  const first = subjectProgress([], subjects, lessons, finishedLessons(records, ['M1', 'M2']));
  assert.deepEqual(subjectProgress([], subjects, lessons, finishedLessons(records, [])), first);
  assert.deepEqual(first, [{ id: 'm', name: 'Mathematics', percent: 20 }]);
});
test('progress: right answers over all exams of a subject, under its real name', () => {
  assert.deepEqual(subjectProgress([result({ maths: { correct: 6, total: 10 } }), result({ maths: { correct: 9, total: 10 } })], subjects, [], NOTHING), [{ id: 'm', name: 'Mathematics', percent: 75 }]);
});
test('progress: exams and reading together give the middle; reading alone counts too', () => {
  const lessons = [...many(10, 'Mathematics'), ...many(4, 'Science')];
  const list = subjectProgress([result({ maths: { correct: 6, total: 10 } })], subjects, lessons, finishedLessons([], ['M1', 'M2', 'S1']));
  assert.deepEqual(list.map((p) => [p.name, p.percent]), [['Mathematics', 40], ['Science', 25]]);
  assert.equal(overall(list), 33);
  assert.equal(overall([]), null); // nothing known is not 0
});
test('progress: lessons under a sibling name (Maths_8) belong to the subject; homework and lessons of others do not', () => {
  const lessons = [item('M1', 'Mathematics_8'), item('M2', 'mathematics'), item('h', 'Mathematics', 'Homework'), item('x', 'Art')];
  assert.deepEqual(subjectProgress([], subjects, lessons, finishedLessons([saved('M1', true), saved('h', true), saved('gone', true)], [])), [{ id: 'm', name: 'Mathematics', percent: 50 }]);
});
test('progress: "Maths_8" and "BIO" are the names the server uses for Mathematics and Biology', () => {
  const own = [...subjects, { _id: 'b', name: 'Biology' }];
  const lessons = [item('M1', 'Maths_8'), item('B1', 'BIO'), item('B2', 'BIO')];
  assert.deepEqual(subjectProgress([result({ biology: { correct: 1, total: 1 } })], own, lessons, finishedLessons([saved('M1', true), saved('B1', true)], [])).map((p) => [p.id, p.percent]), [['b', 75], ['m', 100]]);
});
test('progress: two subjects with one name do not count an exam twice', () => {
  const twins = [{ _id: 'p1', name: 'Physics' }, { _id: 'p2', name: 'Physics' }];
  const own = (id: string, subject: string): Content => ({ _id: id, title: id, type: 'Video', subject: { _id: subject, name: 'Physics' } });
  const list = subjectProgress([result({ physics: { correct: 1, total: 1 } })], twins, [own('a', 'p1'), own('b', 'p2')], finishedLessons([saved('a', false), saved('b', false)], []));
  assert.deepEqual(list.map((p) => [p.id, p.percent]), [['p1', 50], ['p2', 0]]);
});
test('progress: videos, workbooks and materials count when the server sends them (trial accounts)', () => {
  const lessons = ['Video', 'Workbook', 'Material', 'TextBook'].map((type, i) => item(`t${i}`, 'Mathematics', type));
  assert.deepEqual(subjectProgress([], subjects, lessons, finishedLessons([saved('t0', true)], [])).map((p) => p.percent), [25]);
});
test('lessons per subject: without homework, and every lesson in one subject only', () => {
  const by = lessonsBySubject(subjects, [item('a'), item('h', 'Mathematics', 'Homework'), item('b', 'Science'), item('x', 'Art')]);
  assert.deepEqual([...by].map(([id, l]) => [id, l.map((c) => c._id)]), [['m', ['a']], ['s', ['b']]]);
});
test('the overall number is saved only when every answer is there and it has moved', () => {
  assert.equal(progressToSave(true, 40, 30), 40);
  assert.equal(progressToSave(true, 40, 40), null);
  assert.equal(progressToSave(false, 40, 30), null);
  assert.equal(progressToSave(true, null, 30), null);
  assert.equal(progressToSave(true, 0, 30), 0); // everything unticked again
});
test('progress: everything unticked again is 0, not "unknown"', () => {
  assert.deepEqual(subjectProgress([], subjects, many(2, 'Science'), finishedLessons([saved('S1', false)], [])), [{ id: 's', name: 'Science', percent: 0 }]);
});
test('progress: one exam with two subjects counts for both, an exam without questions does not divide by zero', () => {
  assert.deepEqual(subjectProgress([result({ maths: { correct: 1, total: 2 }, science: { correct: 0, total: 0 } })], subjects, [], NOTHING).map((p) => p.percent), [50, 0]);
});
test('marked work stays when the homework has left the library', () => {
  const given = (id: string, homeworkId: Handed['homeworkId'], submittedAt: string): Handed => ({ _id: id, homeworkId, subjectId: { _id: 'm', name: 'Mathematics' }, submissionLink: '/f', submittedAt, grade: 91 });
  const { open, done } = homework([hw('here')], [given('s1', { _id: 'here', title: 'here' }, '2026-12-01'), given('s2', { _id: 'gone', title: 'Old worksheet' }, '2026-12-03'), given('s3', null, '2026-12-02')], now);
  assert.equal(open.length, 0);
  assert.deepEqual(done.map((w) => [w._id, w.title, w.subject?.name, w.gone]), [['gone', 'Old worksheet', 'Mathematics', true], ['s3', 'Homework', 'Mathematics', true], ['here', 'here', undefined, false]]);
});
test('efficiency leaves homework out', () => {
  const list = [hw('h'), { _id: 'a', title: 'a', type: 'Video' }, { _id: 'b', title: 'b', type: 'TextBook' }];
  assert.equal(efficiency(list, [{ percent: 40 }, { percent: null }], new Set(['a', 'h'])), 50);
  assert.equal(efficiency([], [], new Set()), null);
});
test('study time text', () => {
  assert.deepEqual([0, 45, 60, 90, 119.6].map(studyTime), ['0 min', '45 min', '1 hr', '1 hr 30 min', '2 hrs']);
});
test('homework: a day saved as UTC midnight is that day, not the day before; open work is sorted by day', () => {
  const { open, done } = homework([hw('later', '2026-12-28T00:00:00.000Z'), hw('today', '2026-12-25T00:00:00.000Z'), hw('late', '2026-12-24T00:00:00.000Z'), hw('none'), hw('given', '2026-12-20T00:00:00.000Z')],
    [{ _id: 'x', homeworkId: { _id: 'given', title: '' }, submissionLink: '', submittedAt: '2026-12-19' }], now);
  assert.deepEqual(open.map((w) => [w._id, w.late]), [['late', true], ['today', false], ['later', false], ['none', false]]);
  assert.deepEqual(done.map((w) => w._id), ['given']);
});
test('Home shows work of the next 7 days and recent late work only', () => {
  const { open } = homework([hw('old', '2026-12-01'), hw('late', '2026-12-20'), hw('week', '2027-01-01'), hw('far', '2027-01-09'), hw('none')], [], now);
  assert.deepEqual(dueSoon(open, now).map((w) => w._id), ['late', 'week']);
  assert.deepEqual(open.filter((w) => isOld(w, now)).map((w) => w._id), ['old']);
});
test('exam states', () => {
  const e = (startDate: string, endDate: string, more = {}): Exam => ({ _id: 'e', title: '', duration: 1, totalMarks: 1, totalQuestions: 1, startDate, endDate, ...more });
  assert.equal(examState(e('2026-12-25T08:00:00', '2026-12-25T20:00:00'), [], now), 'open');
  assert.equal(examState(e('2026-12-26T08:00:00', '2026-12-26T20:00:00'), [], now), 'coming');
  assert.equal(examState(e('2026-12-20T08:00:00', '2026-12-21T20:00:00'), [], now), 'over');
  assert.equal(examState(e('2026-12-20T08:00:00', '2026-12-21T20:00:00'), [{ examId: 'e' }], now), 'done');
  assert.equal(examState(e('2026-12-25T08:00:00', '2026-12-25T20:00:00', { maxAttempts: 2 }), [{ examId: 'e' }], now), 'open');
});

const work = (id: string, deadline: string) => homework([hw(id, deadline)], [], now).open[0];
const exam = (id: string, startDate: string, endDate: string): Exam => ({ _id: id, title: id, duration: 30, totalMarks: 40, totalQuestions: 10, startDate, endDate });
test('quizzes: daily first, bank and library open at their own address, percent only after a try', () => {
  const list = quizList([{ _id: 'n', totalQuestions: 9 }, { _id: 'd', activityType: 'daily', totalQuestions: 500, dailyPickCount: 5 }], [{ _id: 'l', subject: 'Maths', attempted: true, score: 6, totalPoints: 8, questionCount: 4 }, { _id: 'new', subject: 'Unknown', attempted: false, score: null, questionCount: 7 }]);
  assert.equal(list[3].subject, ''); // the word of the server for a quiz without a subject
  assert.deepEqual(list.map((q) => [q.path, q.questions, q.percent]), [['/iq-rank-boost/quiz/d', 5, null], ['/iq-rank-boost/quiz/n', 9, null], ['/quiz/l', 4, 75], ['/quiz/new', 7, null]]);
});
test('next tasks: late work, open exams, the daily quiz, then the rest of the week', () => {
  const given = { open: [work('later', '2026-12-28'), work('late', '2026-12-24')], exams: [exam('now', '2026-12-25T08:00:00', '2026-12-25T20:00:00'), exam('soon', '2026-12-29T08:00:00', '2026-12-29T20:00:00')], results: [], quizzes: quizList([{ _id: 'q', activityType: 'daily' }], []) };
  assert.deepEqual(nextTasks({ ...given, dailyDone: false }, now).map((t) => t.id), ['late', 'now', 'q', 'later']);
  assert.deepEqual(nextTasks({ ...given, dailyDone: true }, now).map((t) => t.id), ['late', 'now', 'later']);
});
test('calendar: an exam over several days shows its first and last day, one day shows once', () => {
  const days = calendarEvents({ exams: [exam('a', '2026-12-26T08:00:00', '2026-12-28T20:00:00'), exam('b', '2026-12-26T08:00:00', '2026-12-26T20:00:00')], results: [], open: [work('w', '2026-12-27')], quizzes: [], live: [{ _id: 'l', title: 'Doubt class', status: 'scheduled', scheduledStartTime: '2026-12-29T17:00:00' }, { _id: 'x', title: 'No time', status: 'live' }], school: [{ id: 's', title: 'Fair', startDate: '2026-12-30T00:00:00.000Z' }] }, now);
  assert.deepEqual(days.map((e) => [e.id, dayKey(e.day)]), [['a-first', '2026-12-26'], ['a-last', '2026-12-28'], ['b-first', '2026-12-26'], ['w', '2026-12-27'], ['l', '2026-12-29'], ['s', '2026-12-30']]);
});
test('one thing has one colour: the calendar says the same as the lists', () => {
  const days = calendarEvents({ exams: [exam('now', '2026-12-25T08:00:00', '2026-12-25T20:00:00'), exam('soon', '2026-12-29T08:00:00', '2026-12-29T20:00:00')], results: [], open: [work('today', '2026-12-25'), work('later', '2026-12-29')], quizzes: [], live: [], school: [] }, now);
  assert.deepEqual(days.map((e) => [e.id, e.tone]), [['now-first', 'warn'], ['soon-first', 'info'], ['today', dueLabel('2026-12-25', now).tone], ['later', dueLabel('2026-12-29', now).tone]]);
});
test('the week of the daily quiz ends today; a day without a quiz has no score', () => {
  const week = quizWeek({ today: { dateKey: '2026-12-25', completed: true, score: 60 }, history: [{ dateKey: '2026-12-23', score: 80 }, { dateKey: '2026-12-01', score: 10 }] }, now);
  assert.deepEqual(week.filter((d) => d.done), [{ day: '2026-12-23', score: 80, done: true }, { day: '2026-12-25', score: 60, done: true }]);
  assert.equal(week.length, 7);
});
test('bell: tasks first, exams of the next 7 days, marks and remarks of the last 14 days', () => {
  const done = homework([hw('m', '2026-12-20'), hw('o', '2026-11-20')], [{ _id: '1', homeworkId: { _id: 'm', title: 'm' }, submissionLink: '', submittedAt: '2026-12-19', gradedAt: '2026-12-24T10:00:00' }, { _id: '2', homeworkId: { _id: 'o', title: 'o' }, submissionLink: '', submittedAt: '2026-11-19', gradedAt: '2026-11-24T10:00:00' }], now).done;
  const exams = [exam('later', '2026-12-31T08:00:00', '2026-12-31T20:00:00'), exam('soon', '2026-12-29T08:00:00', '2026-12-29T20:00:00'), exam('far', '2027-01-20T08:00:00', '2027-01-20T20:00:00')];
  const list = studentNews({ tasks: nextTasks({ open: [work('w', '2026-12-26')], exams, results: [], quizzes: [], dailyDone: true }, now), exams, results: [], remarks: [{ _id: 'r', remark: 'Good', isPositive: true, createdAt: '2026-12-25T08:00:00' }], done, reports: [{ _id: 'p', sentAt: '2026-11-01T08:00:00' }, { _id: 'read', isRead: true, sentAt: '2026-12-25T08:00:00' }] }, now);
  assert.deepEqual(list.map((n) => [n.id, n.when]), [['w', 'Tomorrow'], ['soon', 'Tue, 29 Dec'], ['later', 'Thu, 31 Dec'], ['m-marked', 'Yesterday'], ['p', '1 Nov'], ['r', 'Today']]);
  assert.equal(list.find((n) => n.id === 'r')!.path, '/student/teachers-report'); // the page that shows remarks
});
