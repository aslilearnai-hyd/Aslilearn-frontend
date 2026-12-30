import { whenBody, whenOf } from './live-rules.ts';
import { trouble } from '../data/trouble.ts';
import { howMany, NOTHING, plus, targets, why, writeCalls, writeMistakes, type WriteForm } from './write-rules.ts';
import { canChange, deliveredOf, groupsOf, nextStep, upTo, withChanges } from './text-rules.ts';
import { checkWords, damaged, linesOf, partName, pieceName, sectionName, stateOf as bookState, toCheck, type Book, type Section } from './book-rules.ts';
import { choicesAt, choose, chapterCalls, chapterProblems, chaptersOf, goesWith, subjectsOf } from './topic-rules.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventBody, eventMistakes, shown, type NewEvent } from './calendar-rules.ts';
import { copiedExamId, copiedWindowOpen, copyTitle, duplicateBody, duplicateForm, duplicateMistakes, examBody, examForm, examMistakes, noRoom, offeredSubjects, questionsOn, subjectsAddress, type OfficeExam } from './exam-form-rules.ts';
import { stateOf } from '../shared/exam.ts';
import { formOfRow, questionBody, questionForm, questionMistakes, sharedTexts, type OfficeQuestion } from './question-form-rules.ts';
import type { Pupil, Sheet } from '../shared/papers.ts';
import { sameName } from './offline-rules.ts';
import { forWhom, quizBody, quizForm, quizMistakes, type OfficeQuiz } from './quiz-form-rules.ts';
import { changes, itemForm, itemMistakes, keepsFile, subjectsAt } from './content-rules.ts';
import { orderBody, orderForm, orderMistakes, sums, type Order } from './order-rules.ts';
import { findMembers, stateWords, type Member } from './trial-rules.ts';

const event = (part: Partial<NewEvent>): NewEvent => ({ title: 'Fair', schoolId: 's1', from: '2026-12-20', to: '', start: '', end: '', eventKind: 'custom', description: '', ...part });
import { moveWeek, weekOf } from '../shared/week.ts';
import { inWords, outcome, together, weak, type Office as ExamOffice } from './analytics-rules.ts';
import { passwordMistakes } from '../shared/password-rules.ts';
test('a new event says what is wrong with it', () => {
  assert.deepEqual(eventMistakes(event({}), '2026-12-20'), {});
  assert.deepEqual(Object.keys(eventMistakes(event({ title: ' ', schoolId: '', from: '' }), '2026-12-20')), ['title', 'schoolId', 'from']);
  assert.ok(eventMistakes(event({}), '2026-12-21').from);
  assert.ok(eventMistakes(event({ to: '2026-12-19' }), '2026-12-01').to);
  assert.ok(eventMistakes(event({ start: '10:00', end: '09:00' }), '2026-12-01').end);
  assert.ok(eventMistakes(event({ end: '09:00' }), '2026-12-01').end);
  assert.equal(eventMistakes(event({ to: '2026-12-22', start: '10:00', end: '09:00' }), '2026-12-01').end, undefined);
});
test('an event fills its days, and is read back the same', () => {
  const b = eventBody(event({ to: '2026-12-22' }));
  assert.equal(new Date(b.startDate).getHours(), 0); assert.equal(new Date(b.endDate).getDate(), 22);
  const at = (part: Partial<NewEvent>) => { const e = eventBody(event(part)); return shown([{ id: 'a', title: e.title, startDate: e.startDate, endDate: e.endDate, type: 'custom', description: 'Priority: Medium\n\nBring a model' }])[0].note; };
  assert.equal(at({}), 'Bring a model');
  assert.equal(at({ start: '09:00', end: '10:30' }), '9:00 am to 10:30 am, Bring a model');
  assert.equal(at({ start: '09:00' }), '9:00 am, Bring a model');
});
test('exams lead to their page and cannot be deleted here', () => {
  const [e] = shown([{ id: 'x', title: 'Unit test', startDate: '2026-12-20T03:30:00Z', endDate: '2026-12-20T15:30:00Z', type: 'exam', meta: { schoolNames: ['All Schools'] } }]);
  assert.equal(e.path, '/super-admin/exams/x'); assert.equal(e.mine, false);
});

const item = { id: 'b1', name: 'Alpha', classLabel: '4 books', price: 1000 };
test('an order: sums, mistakes, and there and back again', () => {
  const f = { ...orderForm(), school: 's1', lines: [{ item, qty: '10', free: '1' }], itemDiscount: '500', specialDiscount: '500', advanceReceived: '80' };
  assert.deepEqual(sums(f), { subtotal: 10000, gst: 1080, grandTotal: 10080, balance: 10000 });
  assert.deepEqual(orderMistakes(f, 'draft'), {});
  assert.deepEqual(Object.keys(orderMistakes(f, 'confirmed')), ['orderType', 'category', 'paymentDueDate']);
  assert.ok(orderMistakes({ ...f, specialDiscount: '9999' }, 'draft').specialDiscount);
  assert.ok(orderMistakes({ ...f, advanceReceived: '99999' }, 'draft').advanceReceived);
  assert.ok(orderMistakes({ ...f, lines: [{ item, qty: '', free: '' }] }, 'draft').lines);
  const old = { ...orderBody(f, 'draft'), id: 'o', orderNumber: 'ORD-1', createdAt: '', schoolId: 'x', adminId: 's1', schoolName: 'Old', brand: 'CBSE' } as Order;
  assert.deepEqual(orderForm(old), f);
  assert.equal(orderBody(f, 'draft', undefined, old).schoolName, 'Old');
});

const m = (part: Partial<Member>) => ({ id: '1', role: 'student', fullName: 'Asha Rao', email: 'asha@example.com', phone: '9000000001', schoolName: 'Green School', subscriptionStatus: 'trial', trialActive: true, trialDaysLeft: 5, ...part }) as Member;
test('the state of a member in words', () => {
  assert.deepEqual(stateWords(m({})), ['5 days left', 'info']); assert.deepEqual(stateWords(m({ trialDaysLeft: 1 })), ['1 day left', 'warn']);
  assert.equal(stateWords(m({ trialActive: false, trialExceeded: true }))[0], 'Trial is over'); assert.equal(stateWords(m({ subscriptionStatus: 'active', trialExceeded: true }))[0], 'Paid');
  assert.equal(findMembers([m({}), m({ id: '2', role: 'teacher' })], 'green asha', 'trial', 'student').length, 1);
});

test('content: the subjects of one place, and what is lost', () => {
  const s = (name: string, part = {}) => ({ _id: name, name, board: 'CBSE', ...part });
  const all = [s('Science_8'), s('Maths_8', { classNumber: '8' }), s('Maths_9'), s('Physics_8', { board: 'IIT', productCategory: 'ALPHA' })];
  assert.deepEqual(subjectsAt(all, { board: 'CBSE', product: '', cls: '8' }).map((x) => x.name), ['Maths_8', 'Science_8']);
  assert.deepEqual(subjectsAt(all, { board: 'IIT', product: 'ALPHA', cls: '8' }).length, 1);
});
test('content: what is missing, and only what changed goes to the server', () => {
  const f = itemForm();
  assert.deepEqual(Object.keys(itemMistakes(f, false)), ['title', 'link']);
  assert.deepEqual(itemMistakes({ ...f, title: 'A' }, true), {});
  assert.deepEqual(Object.keys(itemMistakes({ ...f, title: 'A', type: 'Video', link: 'youtube' }, false)), ['chapter', 'link']);
  const kept = (fileUrl: string) => { const c = { _id: '1', title: 'A', type: 'Video', chapter: '3', fileUrl, subject: { _id: 's', name: 'Science_8' } }; return itemMistakes({ ...itemForm(c), link: '' }, keepsFile(c)); };
  assert.deepEqual(Object.keys(kept('https://youtu.be/abc')), ['link']); // the address stood in the box and was emptied: the server would store nothing
  assert.deepEqual(kept('/uploads/a.mp4'), {}); // an own file never stands in the box: it stays
  const old = itemForm({ _id: '1', title: 'A', type: 'TextBook', chapter: 'Chapter 3', fileUrl: '/uploads/a.pdf', subject: { _id: 's', name: 'x' } });
  assert.equal(old.chapter, '3'); assert.equal(old.link, '');
  assert.deepEqual(changes(old, { ...old, title: ' A ' }), {});
  assert.deepEqual(changes(old, { ...old, title: 'B', chapter: '4', module: '2' }), { title: 'B', chapter: '4' });
});

const exam = (part: Partial<OfficeExam> = {}): OfficeExam => ({ _id: 'e', title: 'Mock', board: 'CBSE', startDate: new Date(2026, 11, 20, 9).toISOString(), endDate: new Date(2026, 11, 22, 18).toISOString(), duration: 60, totalQuestions: 30, totalMarks: 120, classNumber: '8', assignedClasses: ['10', '8'], subjects: ['maths'], ...part });
test('an exam goes through the form without a change', () => {
  const b = examBody(examForm(exam({ isSchoolSpecific: true, targetSchools: [{ _id: 's1' }] })));
  assert.deepEqual([b.assignedClasses, b.startDate, b.endDate, b.targetSchools, b.isSchoolSpecific, b.isAllBoards], [['8', '10'], exam().startDate, exam().endDate, ['s1'], true, false]);
  assert.deepEqual(examBody(examForm(exam({ isAllBoards: true, targetSchools: ['s1'] }))).targetSchools, []);
  assert.equal(stateOf(exam(), new Date(2026, 11, 21)), 'open'); assert.equal(stateOf(exam(), new Date(2026, 11, 23)), 'over');
});
test('an exam says what is wrong with it', () => {
  assert.deepEqual(examMistakes(examForm(exam())), {});
  assert.deepEqual(Object.keys(examMistakes(examForm())), ['title', 'classes', 'subjects', 'questions', 'marks', 'fromDay', 'toDay']);
  assert.deepEqual(Object.keys(examMistakes(examForm(exam()), { questions: 31, marks: 10 })), ['questions']);
  assert.ok(examMistakes({ ...examForm(exam()), toDay: '2026-12-20', toTime: '08:00' }).toDay);
});
test('a copy of an exam keeps its window, and the new name ends with (Copy)', () => {
  const f = duplicateForm(exam());
  assert.equal(copyTitle('Mock'), 'Mock (Copy)');
  assert.equal(f.title, 'Mock (Copy)');
  assert.deepEqual([f.fromDay, f.fromTime, f.toDay, f.toTime], [examForm(exam()).fromDay, examForm(exam()).fromTime, examForm(exam()).toDay, examForm(exam()).toTime]);
  assert.deepEqual(duplicateMistakes(f), {});
  assert.deepEqual(Object.keys(duplicateMistakes({ ...f, title: ' ', fromDay: '', toDay: '' })), ['title', 'fromDay', 'toDay']);
  assert.ok(duplicateMistakes({ ...f, toDay: f.fromDay, toTime: '08:00' }).toDay);
  const b = duplicateBody(f);
  assert.deepEqual([b.title, b.startDate, b.endDate], ['Mock (Copy)', exam().startDate, exam().endDate]);
  assert.equal(copiedWindowOpen(f, new Date(2026, 11, 21)), true);
  assert.equal(copiedWindowOpen(f, new Date(2026, 11, 23)), false);
  assert.equal(questionsOn(exam({ actualQuestionCount: 4 })), 4);
});
test('the new exam id is read from whichever shape the server sends', () => {
  assert.equal(copiedExamId({ data: { exam: { _id: 'n1' } } }), 'n1');
  assert.equal(copiedExamId({ data: { _id: 'n2' } }), 'n2');
  assert.equal(copiedExamId({ data: { id: 'n3' } }), 'n3');
  assert.equal(copiedExamId({ exam: { _id: 'n4' } }), 'n4');
  assert.equal(copiedExamId({ _id: 'n5' }), 'n5');
  assert.equal(copiedExamId({ success: true }), '');
});
const asked = (part: Partial<OfficeQuestion>): OfficeQuestion => ({ _id: 'q', questionText: 'What?', questionType: 'mcq', marks: 4, options: ['A', 'B'].map((text) => ({ text })), correctAnswer: 'B', ...part });
test('a question goes through the form without a change', () => {
  const b = questionBody(questionForm(asked({ negativeMarks: 1, sharedMatterId: 'C1', sharedMatterKind: 'case', sharedMatterText: 'Read' })));
  assert.deepEqual([b.correctAnswer, b.options, b.marks, b.negativeMarks, b.sharedMatterId, b.applySharedMatterToGroup], ['B', [{ text: 'A', isCorrect: false }, { text: 'B', isCorrect: true }], 4, 1, 'C1', true]);
  assert.deepEqual(questionBody(questionForm(asked({ questionType: 'multiple', correctAnswer: ['A', 'B'] }))).correctAnswer, ['A', 'B']);
  assert.equal(questionBody(questionForm(asked({ questionType: 'integer', options: [], correctAnswer: -3 }))).correctAnswer, -3);
  const m = questionBody(questionForm(asked({ questionType: 'match_following', matchColumnI: [{ key: 'A', text: 'Force' }], matchColumnII: [{ key: '1', text: 'Newton' }] })));
  assert.deepEqual([m.matchColumnI, m.matchColumnII], [[{ key: 'A', text: 'Force' }], [{ key: '1', text: 'Newton' }]]);
});
test('a question says what is wrong with it', () => {
  assert.deepEqual(questionMistakes(questionForm(asked({}))), {});
  assert.deepEqual(Object.keys(questionMistakes({ ...questionForm(), subject: '' })), ['subject', 'text', 'options']);
  assert.match(questionMistakes(questionForm(asked({ options: [{ text: 'A' }, { text: 'a ' }], correctAnswer: 'A' }))).options!, /same/);
  assert.ok(questionMistakes(questionForm(asked({ questionType: 'integer', correctAnswer: '4.5' }))).number);
  assert.deepEqual(Object.keys(questionMistakes({ ...questionForm(asked({ questionType: 'assertion_reason', questionText: '' })) })), ['assertion', 'reason']);
});
test('a question read from a paper', () => {
  const row = (part = {}) => ({ row: 1, questionText: 'Find x', questionType: 'mcq' as const, subject: 'maths', marks: 2, option1: '1', option2: '2', option3: '', option4: '', correctAnswer: 'b', explanation: '', ...part });
  const f = formOfRow(row(), ['maths']); assert.deepEqual([f.options.map((o) => o.right), f.marks, questionMistakes(f)], [[false, true, false, false], '1', {}]);
  assert.equal(formOfRow(row({ subject: 'art' }), ['maths', 'physics']).subject, ''); assert.equal(formOfRow(row({ subject: '' }), ['maths']).subject, 'maths');
  assert.equal(formOfRow(row({ questionType: 'integer', correctAnswer: '= 1,200 cm' }), ['maths']).number, '1200');
  assert.deepEqual(sharedTexts([asked({ sharedMatterId: 'a', sharedMatterKind: 'case', sharedMatterText: 'T' }), asked({ sharedMatterId: 'a', sharedMatterKind: 'case', sharedMatterText: 'T' }), asked({})]), [{ id: 'a', text: 'T' }]);
});

test('sheets find their student by name only when it is sure', () => {
  const row = (id: string, candidateName: string, userId: string | null = null) => ({ _id: id, candidateName, userId }) as Sheet, p = (id: string, fullName: string) => ({ _id: id, fullName }) as Pupil;
  assert.deepEqual(sameName([row('1', 'ASHA  RAO'), row('2', 'RAM'), row('3', 'MIRA'), row('4', 'MIRA'), row('5', 'TARA'), row('6', 'X', 't'), row('7', '')], [p('a', 'Asha Rao'), p('r1', 'Ram'), p('r2', 'ram'), p('m', 'Mira'), p('t', 'Tara')]), [{ rowId: '1', userId: 'a' }]);
});
test('a quiz goes through the form without a change, and only its own audience is kept', () => {
  const q = { _id: 'q', title: 'Maths', type: 'weekly', difficulty: 'hard', points: 0, duration: 10, subject: { _id: 's', name: 'x' }, classNumber: 'all', questions: 3, isActive: false, promptOnLogin: true, scheduleType: 'weekly', scheduleDays: [0, 3], audienceType: 'schools', targetSchools: ['a'], targetUserIds: ['u'], description: '', createdAt: '' } as OfficeQuiz, b = quizBody(quizForm(q));
  assert.deepEqual([b.scheduleDays, b.targetSchools, b.targetUserIds, b.promptOnLogin, b.isActive, b.points, b.classNumber, b.type], [[0, 3], ['a'], [], false, false, 0, 'all', 'weekly']);
  assert.deepEqual(Object.keys(quizMistakes({ ...quizForm(), schedule: 'weekly', audience: 'specific_members', duration: '' })), ['title', 'subject', 'duration', 'days', 'members']);
});
test('a choice empties what is below it', () => {
  const at = { board: 'CBSE', product: '', cls: 'Class 9', subject: 'Science', topic: 'Motion', part: 'Speed' };
  assert.deepEqual(choose(at, 'subject', 'Maths'), { ...at, subject: 'Maths', topic: '', part: '' });
  assert.deepEqual(choicesAt({ 'Class 10': {}, 'Class 9': { Science: { '2. Force': ['Push'], '1. Motion': [] } } }, { ...at, topic: '2. Force' }), { classes: ['Class 9', 'Class 10'], subjects: ['Science'], topics: ['2. Force', '1. Motion'], parts: ['Push'] });
});
test('a book says one thing about its state', () => {
  const b = (processingStatus: string, m = {}) => bookState({ processingStatus, curriculumMapping: m } as Book).id;
  assert.deepEqual([b('pending', { status: 'ready' }), b('failed'), b('needs_ocr'), b('indexed', { status: 'ready' }), b('indexed'), b('indexed', { status: 'needs_review', gates: [{ key: 'math_qa', label: '', pass: false }] }), b('indexed', { status: 'needs_review', gates: [{ key: 'review', label: '', pass: false }] })], ['busy', 'failed', 'scan', 'ready', 'not_mapped', 'formula_check', 'needs_review']);
  assert.equal(checkWords({ key: 'chapters', label: '', pass: false, detail: '2/3 chapters matched' }), 'Only 2 of 3 chapters of the book are known in the app');
  assert.equal(checkWords({ key: 'review', label: '', pass: false, detail: '1 chunk(s) wait' }), '1 piece of text waits for you. The AI does not use it yet');
  assert.equal(checkWords({ key: 'new', label: 'New gate', pass: false, detail: 'x' }), 'New gate: x');
});
test('what waits for a person, and which parts have no text', () => {
  const s = (more: object) => ({ sectionKey: 'k', level: 2, wordCount: 100, mappingStatus: 'auto_mapped', aiSubtopicId: 'p', ...more }) as Section;
  assert.equal(toCheck([s({}), s({ mappingStatus: 'unmapped' }), s({ mappingStatus: 'unmapped', wordCount: 3 }), s({ aiSubtopicId: '' }), s({ aiSubtopicId: '', kind: 'exercise' }), s({ aiSubtopicId: '', mappingStatus: 'reviewed' }), s({ aiSubtopicId: '', mappingMethod: 'intro_section' }), s({ aiSubtopicId: '', level: 1 })]).length, 2);
  const part = (id: string, chunkCount: number) => ({ aiSubtopicId: id, name: id, chunkCount, assets: {} }), curriculum = [{ aiTopicKey: 'a', topicName: 'A', topicLevelChunks: 2, subtopics: [part('1', 3), part('2', 0), part('3', 0)] }, { aiTopicKey: 'b', topicName: 'B', topicLevelChunks: 0, subtopics: [part('4', 0)] }];
  assert.deepEqual(linesOf({ curriculum, mapping: { subtopicCoverage: [{ aiSubtopicId: '3', aiTopicKey: 'a', status: 'not_covered_by_source' }] } }).map((l) => l.state), ['full', 'full', 'gap', 'absent']);
  assert.equal(partName({ number: '1.2', name: '1.2 Speed' }), '1.2 Speed'); assert.equal(sectionName({ title: 'Motion', chapterTitle: 'motion', preview: 'A car moves' }), '“A car moves…”');
  assert.equal(pieceName({ chapter: '', chunkLabel: 'Ch 1 › 1.2 Speed · part 1 of 1' }), 'Chapter 1, 1.2 Speed'); assert.equal(pieceName({ chapter: '', chunkLabel: 'Ch 1 › 1.2 Speed · part 2 of 3' }), 'Chapter 1, 1.2 Speed, part 2 of 3');
});

test('a chapter is sent as the few changes it has', () => {
  const place = { board: 'CBSE', product: '', cls: 'Class 9', subject: 'Science' }, row = (id: string, subTopic: string, more = {}) => ({ _id: id, board: 'CBSE', classLabel: 'Class 9', subject: 'Science', topicName: '1. Motion', subTopic, ...more }), rows = [row('a', '1.1 Path'), row('b', '1.2 Speed')], same = { name: '1. Motion', parts: {}, gone: [], more: '' };
  assert.deepEqual(chapterCalls(rows, same, place), []);
  assert.deepEqual(chapterCalls(rows, { ...same, parts: { b: ' 1.2  Velocity ' }, gone: ['a'], more: '1.3 Graphs\n\n1.3 Graphs\n1.2 Velocity' }, place), [{ method: 'DELETE', id: 'a' }, { method: 'PUT', id: 'b', body: { subTopic: '1.2 Velocity' } }, { method: 'POST', body: { board: 'CBSE', productCategory: '', classLabel: 'Class 9', subject: 'Science', label: '', topicName: '1. Motion', subTopics: ['1.3 Graphs'] } }]);
  const labelled = [row('a', '1.1 Path', { label: 'Chapter 1', topicName: 'Chapter 1 - Motion' })];
  assert.deepEqual(chapterCalls(labelled, { ...same, name: 'Chapter 1 - Moving' }, place)[0].body, { topicName: 'Chapter 1 - Moving', label: 'Chapter 1' });
  assert.deepEqual(chapterCalls(labelled, { ...same, name: 'Moving' }, place)[0].body, { topicName: 'Moving', label: '' });
  assert.equal(chapterProblems(rows, { ...same, gone: ['a', 'b'] }).more !== '', true); assert.deepEqual(Object.keys(chapterProblems(rows, { ...same, parts: { a: ' ' } }).parts), ['a']);
});
test('chapters keep their order and tell which product lends them', () => {
  const r = (id: string, topicName: string, productCategory = '') => ({ _id: id, board: 'IIT/NEET', classLabel: 'Class 9', subject: 'Maths', topicName, subTopic: id, productCategory });
  assert.deepEqual(chaptersOf([r('1', 'B'), r('2', 'A'), r('3', 'B'), r('4', 'A', 'ALPHA')]).map((c) => [c.name, c.from, c.rows.length]), [['B', '', 2], ['A', '', 1], ['A', 'ALPHA', 1]]);
  assert.deepEqual(subjectsOf({ 'Class 10': { Maths: { X: ['1'] } }, 'Class 9': { Science: { Y: ['1', '2'], Z: ['3'] } } }), [{ cls: 'Class 9', subject: 'Science', chapters: 2, parts: 3 }, { cls: 'Class 10', subject: 'Maths', chapters: 1, parts: 1 }]);
});

test('a stored text: what the student gets, and what can be changed', () => {
  const v2 = { schema: 'asli-v2-six-section', core: { cards: [{ front: 'A', back: 'B' }] } }, second = { cards: [{ front: 'old', back: 'B' }] };
  assert.equal(deliveredOf({ toolName: 'my-study-decks', metadata: { structuredContent: v2, legacyStructuredContent: second } }), second); assert.equal(canChange({ metadata: { structuredContent: v2, legacyStructuredContent: second } }), false);
  assert.ok(JSON.stringify(deliveredOf({ toolName: 'my-study-decks', metadata: { structuredContent: v2 } })).includes('"front":"A"')); assert.equal(canChange({ metadata: { structuredContent: v2 } }), true); assert.equal(deliveredOf({ toolName: 'x' }), null);
});
test('every sentence has a place, and only the changed places change', () => {
  const root = { title: 'Friction', goals: ['Say it', 'Use it'], sections: [{ sectionName: 'Choose', count: 2, questions: [{ question: 'Q1', options: ['a', 'b'], marks: 1 }, { question: 'Q2', type: 'MCQ' }] }] }, groups = groupsOf(root);
  assert.deepEqual(groups.map((g) => [g.key, g.title, g.leaves.map((l) => l.label)]), [['top', '', ['Title', 'Goals 1', 'Goals 2']], ['sections.0', 'Choose', ['Section name']], ['sections.0.questions.0', 'Choose, question 1', ['Question', 'Options 1', 'Options 2']], ['sections.0.questions.1', 'Choose, question 2', ['Question']]]);
  const twice = groupsOf({ title: 'F', paper_title: 'F', sections: [{ questions: [{ question: 'Q', answer: 'F' }] }], questions: [{ question: 'Q', answer: 'F' }], bare: ['Q', 'R'] });
  assert.deepEqual(twice.map((g) => [g.entry, g.leaves.map((l) => l.at)]), [[undefined, [['title', 'paper_title'], ['bare.1']]], [['sections.0.questions.0', 'questions.0', 'bare.0'], [['sections.0.questions.0.question', 'questions.0.question', 'bare.0'], ['sections.0.questions.0.answer', 'questions.0.answer']]]]);
  const next = withChanges(root, { 'sections.0.questions.1.question': 'New' }, ['sections.0.questions.0']) as typeof root;
  assert.deepEqual(next, { ...root, sections: [{ sectionName: 'Choose', count: 1, questions: [{ question: 'New', type: 'MCQ' }] }] }); assert.equal(root.sections[0].questions.length, 2);
});
test('the way down to a text and back up', () => {
  const q = new URLSearchParams('board=CBSE&toolName=a&classLabel=&subject=S'); assert.equal(nextStep(q), 'topic'); assert.equal(upTo(q, 'classLabel').toString(), 'board=CBSE&toolName=a');
});

const write = (more: Partial<WriteForm> = {}): WriteForm => ({ from: 'none', tool: 'mock-test-builder', book: '', at: { board: 'CBSE', product: '', cls: 'Class 9', subject: 'Science', topic: '2. Force', part: '' }, parts: [], whole: false, how: 'each', count: '3', questions: '10', kind: 'All Types', level: 'medium', minutes: '30', quality: 'premium', fresh: false, ...more });
test('what the AI is asked to write', () => {
  const all = ['a', 'b', 'c'], bodies = (f: WriteForm) => writeCalls(f, all, 'Mock Test').map((c) => c.body);
  assert.deepEqual(targets(write()), ['Whole chapter']); assert.equal(howMany(write({ parts: ['a', 'b'], whole: true })), 9); assert.equal(howMany(write({ parts: ['a', 'b'], how: 'together' })), 3); assert.equal(howMany(write({ parts: ['a', 'b'], how: 'together', tool: 'my-study-decks' })), 6);
  const [one] = bodies(write()); assert.equal(one.subtopicName, 'Whole chapter'); assert.equal(one.chapterScope, true); assert.deepEqual(one.extraParams, { questionCount: 10, numberOfQuestions: 10, duration: 30 });
  assert.deepEqual(bodies(write({ parts: ['a', 'b'], whole: true })).map((b) => [b.subtopicName, b.chapterScope]), [['a', undefined], ['b', undefined], ['Whole chapter', true]]);
  assert.deepEqual(bodies(write({ parts: ['a', 'b'], how: 'together' })).map((b) => [b.subtopicName, b.subTopics, b.combineSubtopics]), [['a', ['a', 'b'], true]]);
  const book = write({ from: 'book', book: 'B1' }); assert.deepEqual(bodies(book).map((b) => [b.subtopicName, b.chapterScope, b.async]), [['', true, true]]);
  const [some] = bodies({ ...book, parts: ['a', 'b'] }); assert.deepEqual([some.expandSubtopics, some.includeWholeChapter, some.subTopics, some.chapterScope], [true, false, ['a', 'b'], undefined]); assert.equal(bodies({ ...book, parts: ['a', 'b'], whole: true, how: 'together' }).length, 2);
});
test('writing: mistakes and reasons in plain words', () => {
  assert.deepEqual(writeMistakes(write()), {}); assert.deepEqual(Object.keys(writeMistakes(write({ tool: '', count: '26', at: { board: '', product: '', cls: '', subject: '', topic: '', part: '' } }))), ['tool', 'board', 'cls', 'subject', 'topic', 'count']); assert.deepEqual(Object.keys(writeMistakes(write({ from: 'book', count: '1.5', questions: '0' }))), ['book', 'count', 'questions']);
  assert.match(why('Slot 2: 503 UNAVAILABLE'), /too much to do/); assert.equal(why('Slot 1: Answer key does not match', 'a'), 'a: Answer key does not match');
  const sum = plus(plus(NOTHING, { savedCount: 2, cost: { inr: 1.5 }, failures: ['Slot 3: unknown error'] }, 3, 'a'), { savedCount: 3, mode: 'random_retrieval', bookTextUsed: false }, 3); assert.deepEqual(sum, { saved: 5, wanted: 6, inr: 1.5, failures: ['a: The AI sent nothing that can be used.'], reused: 3, noBook: true });
});

const officeWith = (id: string, results: number, average: number, more: Partial<ExamOffice> = {}): ExamOffice => ({ adminId: id, adminName: id, adminEmail: `${id}@example.com`, topScorers: [], performanceDistribution: { good: { range: '80-89%', count: results, percentage: 100 } }, performanceTrends: [], subjectAnalysis: [], uniqueStudents: results, totalAttempts: results, averageScore: average, ...more });
test('schools put together: a big school counts more than a small one', () => {
  const s = (totalExams: number, totalScore: number, highestScore: number) => ({ subject: 'Maths', totalExams, totalScore, averageScore: 0, highestScore, lowestScore: 10 });
  const t = together([officeWith('a', 3, 90, { subjectAnalysis: [s(3, 270, 95)] }), officeWith('b', 1, 50, { subjectAnalysis: [{ ...s(1, 50, 50), subject: 'maths', lowestScore: 5 }] })]);
  assert.equal(t.average, 80); assert.deepEqual(t.spread, [{ range: '80 to 89%', count: 4, share: 100 }]);
  assert.equal(t.subjects.length, 1); assert.equal(t.subjects[0].averageScore, 80); assert.equal(t.subjects[0].highestScore, 95); assert.equal(t.subjects[0].lowestScore, 5);
  assert.equal(together([]).average, 0); assert.deepEqual(together([]).spread, []);
});
test('a school without results is not called weak', () => assert.deepEqual(weak([officeWith('new', 0, 0), officeWith('low', 2, 40), officeWith('good', 2, 80)]).map((x) => x.adminId), ['low']));
test('a report is about a week from Monday; nonsense in the address is this week', () => {
  const now = new Date(2026, 11, 27); // a Sunday
  assert.equal(weekOf(new URLSearchParams(), now), '2026-12-21'); assert.equal(weekOf(new URLSearchParams('week=2026-12-23'), now), '2026-12-21'); assert.equal(weekOf(new URLSearchParams('week=soon'), now), '2026-12-21'); assert.equal(moveWeek('2026-12-28', 1), '2027-01-04');
});
test('the log speaks in words, without ids', () => {
  assert.equal(inWords({ summary: 'GET /api/super-admin/admins/6b30788e7d1859bbb605bdfd → 200', method: 'GET', path: '/api/super-admin/admins/6b30788e7d1859bbb605bdfd', source: 'http' }), 'Looked at: schools');
  assert.equal(inWords({ summary: 'Student deleted: Asha', method: 'DELETE', path: '/api/x', source: 'handler' }), 'Student deleted: Asha'); assert.equal(inWords({ summary: '', method: 'POST', path: '/api/', source: 'http' }), 'Sent: the app');
  assert.deepEqual([200, 403, 404, 500, null].map((c) => outcome(c).words), ['Worked', 'Not allowed', 'Refused', 'Error', 'Worked']);
});
test('a new password is long enough and really new', () => { assert.ok(passwordMistakes({ now: '', next: 'x' }).now); assert.ok(passwordMistakes({ now: 'old', next: 'short' }).next); assert.ok(passwordMistakes({ now: 'the same one', next: 'the same one' }).next); assert.deepEqual(passwordMistakes({ now: 'old', next: 'long enough' }), { now: '', next: '' }); });

const quiz = (part: Partial<OfficeQuiz>) => ({ _id: 'q', title: 'x', type: 'quiz', difficulty: 'easy', points: 1, duration: 5, subject: { _id: 's', name: 'x' }, classNumber: '8', questions: 1, isActive: true, promptOnLogin: true, scheduleType: 'once', scheduleDays: [], audienceType: 'all_schools', targetSchools: [], targetUserIds: [], description: '', createdAt: '', ...part }) as OfficeQuiz;
test('a quiz only for trial members stays theirs, also when the server kept both answers', () => {
  const q = quiz({ trialOnly: true }), b = quizBody(quizForm(q));
  assert.equal(b.audienceType, 'trial'); assert.equal(b.trialOnly, true); assert.equal(b.promptOnLogin, true); assert.equal(forWhom(q), 'Trial members');
  assert.equal(forWhom(quiz({})), 'All schools');
});
test('a live lesson that is over stays over while its words are corrected', () => {
  const over = whenOf({ status: 'ended', scheduledStartTime: '2026-12-01T10:00:00Z' });
  assert.equal(over.when, 'over'); assert.deepEqual(whenBody(over, over), {});
  assert.equal(whenOf({ status: 'cancelled' }).when, 'over');
  const live = whenOf({ status: 'live' }); assert.deepEqual(whenBody(live, live), {});
  assert.equal(whenBody({ ...over, when: 'now' }, over).status, 'live');
  const planned = whenOf({ status: 'scheduled', scheduledStartTime: '2026-12-30T10:00:00Z' }); assert.deepEqual(whenBody(planned, planned), {});
  assert.deepEqual(whenBody({ ...planned, time: '18:00', day: '2026-12-30' }, planned), { status: 'scheduled', scheduledStartTime: new Date('2026-12-30T18:00').toISOString() });
  assert.equal(whenBody(whenOf(), undefined).status, 'live');
});
test('a question goes in only while its marks fit: else the server changes the marks of the others', () => {
  assert.equal(noRoom(10, 9, 1), ''); assert.ok(noRoom(10, 10, 1)); assert.ok(noRoom(10, 8, 4)); assert.equal(noRoom(undefined, 500, 4), '');
});
test('what is emptied in a question is sent empty', () => {
  assert.equal(questionBody({ ...questionForm(), section: '' }).sectionHeading, '');
  const b = questionBody({ ...questionForm(), sharedId: 'g1', sharedKind: 'case', shared: ' ' });
  assert.equal(b.sharedMatterId, ''); assert.equal(b.sharedMatterKind, ''); assert.equal(b.applySharedMatterToGroup, false);
});
test('two columns without answers to choose from can be changed, and keep their stored answer', () => {
  const q = { _id: 'm', questionType: 'match_following', subject: 'maths', questionText: 'Match', matchColumnI: [{ key: 'A', text: 'x' }, { key: 'B', text: 'y' }], matchColumnII: [{ key: '1', text: 'x' }, { key: '2', text: 'y' }], correctAnswer: 'A-1, B-2', options: [], marks: 1 } as unknown as OfficeQuestion;
  const f = questionForm(q), b = questionBody(f);
  assert.deepEqual(questionMistakes(f), {}); assert.equal('options' in b, false); assert.equal('correctAnswer' in b, false);
  assert.ok(questionMistakes({ ...f, one: 'A. x' }).options); assert.ok(questionMistakes({ ...questionForm(), kind: 'match_following', text: 'x', one: 'A. x\nB. y', two: '1. x\n2. y' }).options);
});
test('damaged formulas: every place is listed, not only the first twelve', () => {
  const s = (k: string) => ({ sectionKey: k, level: 1, title: k, preview: `text ${k}` });
  const list = damaged({ mapping: { mathQa: { samples: [{ sectionKey: 'a', title: 'a', snippet: 'near' }], flaggedKeys: ['a', 'b', 'gone'] } }, sections: [s('a'), s('b')] } as never);
  assert.deepEqual(list.map((x) => [x.sectionKey, x.snippet]), [['a', 'near'], ['b', 'text b']]);
});
test('after an error the words say only what is sure', () => {
  assert.equal(trouble({ status: 400, message: 'Bad' }).title, 'Nothing was changed'); assert.equal(trouble({ status: 400, message: 'Bad' }).description, 'Bad');
  for (const e of [new TypeError('Failed to fetch'), { status: 504, message: 'x' }, { status: 502, message: 'x' }]) assert.match(trouble(e).description, /may still/);
  assert.equal(trouble({ status: 500, message: 'Broken' }).title, 'It did not work');
});
test('deleting for ALPHA also takes chapters without a product, never borrowed ones', () => {
  const c = (from: string, n: number) => ({ from, rows: Array(n).fill({}) }) as never;
  assert.equal(goesWith([c('ALPHA', 2), c('', 3), c('NEET', 4)], 'ALPHA'), 5); assert.equal(goesWith([c('ALPHA', 2), c('', 3)], ''), 3); assert.equal(goesWith([c('NEET', 2), c('', 3)], 'NEET'), 2);
});
test('exam: the subjects come from the board, and what the saved exam has already stays', () => {
  const s = (value: string) => ({ value, name: value }), iit = [{ title: 'IIT/NEET', subjects: [s('maths'), s('physics')] }];
  const mixed = [...iit, { title: 'General', subjects: [s('science')] }];
  assert.equal(subjectsAddress({ ...examForm(), board: 'CBSE', classes: ['8', '9'] }), '/api/public/board-subjects?board=CBSE&classes=8%2C9&allBoards=false');
  assert.equal(subjectsAddress({ ...examForm(), whom: 'all' }), '/api/public/board-subjects?board=CBSE&classes=&allBoards=true');
  // CBSE with English chosen, then the board becomes IIT: English falls out
  assert.deepEqual(offeredSubjects(iit, ['maths', 'english']).chosen, ['maths']);
  // an exam that was saved with English keeps it, and shows it
  const old = offeredSubjects(iit, ['maths', 'english'], ['maths', 'english']);
  assert.deepEqual(old.chosen, ['maths', 'english']);
  assert.deepEqual(old.groups.map((g) => [g.title, g.subjects.map((x) => x.value)]), [['IIT/NEET', ['maths', 'physics']], ['Saved with this exam', ['english']]]);
  assert.deepEqual(offeredSubjects(mixed, []).groups.length, 2);
});
