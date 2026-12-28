import assert from 'node:assert/strict';
import test from 'node:test';
import { bookPages, drivePreview, findLessons, inOrder, kindOf, named, lessonNote, lessonTitle, typeGroups, type Content } from '../shared/lesson.ts';
import { liveNow } from '../shared/live.ts';
import { forTopic, lessonPath, nextLessons } from './learn.ts';

const c = (x: Partial<Content> & { _id: string }): Content => ({ title: x._id, type: 'TextBook', subject: { _id: 'm', name: 'Maths_8' }, ...x });

test('what opens a lesson: the address decides first, then the type', () => {
  assert.equal(kindOf(c({ _id: '1', type: 'Video', fileUrl: 'https://youtu.be/jNQXAC9IVRw' })), 'youtube');
  assert.equal(kindOf(c({ _id: '1', type: 'Material', fileUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' })), 'youtube');
  assert.equal(kindOf(c({ _id: '1', type: 'TextBook', fileUrl: 'https://drive.google.com/file/d/abc/view' })), 'drive');
  assert.equal(kindOf(c({ _id: '1', type: 'Video', fileUrl: '/uploads/a.mp4?exp=1&sig=x.pdf' })), 'video');
  assert.equal(kindOf(c({ _id: '1', type: 'Audio', fileUrl: '/uploads/a.ogg' })), 'audio');
  assert.equal(kindOf(c({ _id: '1', type: 'Material', fileUrl: '/uploads/a.PNG?sig=1' })), 'image');
  assert.equal(kindOf(c({ _id: '1', type: 'Material', fileUrl: '/uploads/a.pdf?exp=1&sig=2' })), 'book');
  assert.equal(kindOf(c({ _id: '1', type: 'TextBook', fileUrl: 'https://ncert.nic.in/textbook?x' })), 'book', 'a textbook without an ending is a PDF');
  assert.equal(kindOf(c({ _id: '1', type: 'Workbook', fileUrl: '/uploads/a.docx' })), 'file', 'Word cannot be shown in the reader');
  assert.equal(kindOf(c({ _id: '1', type: 'TextBook', fileUrl: ' ' })), 'none');
  assert.equal(kindOf(c({ _id: '1', type: 'Video', fileUrl: 'https://' })), 'none', 'the server keeps any text as an address');
});

test('a book opens in the reader, homework on its own page, the rest on the lesson page', () => {
  assert.equal(lessonPath(c({ _id: '1', fileUrl: '/uploads/a.pdf' })), '/pdf-reader?lesson=1&subject=m');
  assert.equal(lessonPath(c({ _id: '2', type: 'Homework', fileUrl: '/uploads/a.pdf' })), '/student/homework?id=2');
  assert.equal(lessonPath(c({ _id: '3', type: 'Video', fileUrl: 'https://youtu.be/jNQXAC9IVRw' })), '/student/lesson?id=3&subject=m');
  assert.equal(lessonPath(c({ _id: '4', type: 'Video', fileUrl: '/uploads/a.mp4', subject: null })), '/student/lesson?id=4');
});

test('one order: subject, chapter number or name, kind, title', () => {
  const list = [c({ _id: 'chart', title: 'Chart: forces', type: 'Material', chapter: 'Friction' }), c({ _id: 'friction', type: 'Video', chapter: 'Friction' }), c({ _id: 'crop-book', chapter: 'Crop Production' }), c({ _id: 'crop', type: 'Video', chapter: 'Crop Production' }),
    c({ _id: 'ten', chapter: '10' }), c({ _id: 'two', chapter: '2' }), c({ _id: 'art', chapter: 'Z', subject: { _id: 'a', name: 'Art' } })];
  assert.deepEqual(inOrder(list).map((l) => l._id), ['art', 'two', 'ten', 'crop', 'crop-book', 'friction', 'chart']);
  assert.equal(nextLessons(list.slice(0, 4), new Set())[0]._id, 'crop');
});

test('names: number words are not doubled, an empty title falls back to the topic', () => {
  assert.equal(lessonTitle(c({ _id: '1', title: '', topic: 'Friction' })), 'Friction');
  assert.equal(lessonNote(c({ _id: '1', title: 'Notes', chapter: '3', topic: 'Friction' })), 'Chapter 3, Friction');
  assert.equal(lessonNote(c({ _id: '1', title: 'Friction', chapter: 'Friction', topic: 'Friction' })), '');
  assert.equal(lessonNote(c({ _id: '1', type: 'Video', title: 'Friction', duration: 11 })), '11 min');
  assert.equal(lessonNote(c({ _id: '1', type: 'Video', title: 'Friction', duration: 660 })), '11 min', 'from 600 on it is seconds');
});

test('one group per type in the old order, chapters in number order, the IIT part at the end by track', () => {
  const list = [c({ _id: 'b10', chapter: '10' }), c({ _id: 'b2', chapter: '2' }), c({ _id: 'v', type: 'Video' }), c({ _id: 'x', type: 'Other' }), c({ _id: 'g' }), c({ _id: 'a', type: 'Material' })];
  const groups = typeGroups(list, (l) => (l._id === 'g' ? 'IIT Gamma' : l._id === 'a' ? 'IIT Alpha' : ''));
  assert.deepEqual(groups.map((g) => [g.title, g.lessons.map((l) => l._id)]), [['Videos', ['v']], ['Textbooks', ['b2', 'b10']], ['Other', ['x']], ['IIT Alpha', ['a']], ['IIT Gamma', ['g']]]);
});

test('next: the first unfinished lesson after this one, then from the start; never itself', () => {
  const list = ['1', '2', '3', '4'].map((_id) => c({ _id, chapter: _id }));
  assert.deepEqual(nextLessons(list, new Set(['1', '4']), '3').map((l) => l._id), ['2']);
  assert.deepEqual(nextLessons(list, new Set()).map((l) => l._id), ['1', '2', '3', '4']);
  assert.deepEqual(nextLessons(list, new Set(['1', '2', '3', '4']), '3'), []);
});

test('search looks in title, chapter, topic, text and subject; every word must be there', () => {
  const list = [c({ _id: '1', title: 'Force and pressure', topic: 'Friction' }), c({ _id: '2', title: 'Rational numbers', type: 'Video', subject: { _id: 's', name: 'Science' } })];
  assert.deepEqual(findLessons(list, { text: 'friction force' }).map((l) => l._id), ['1']);
  assert.deepEqual(findLessons(list, { type: 'Video' }).map((l) => l._id), ['2']);
  assert.deepEqual(findLessons(list, { subject: 'Science' }).map((l) => l._id), ['2']);
  assert.deepEqual(findLessons(list, { subject: 'Mathematics' }).map((l) => l._id), ['1'], 'Maths_8 is Mathematics');
});

test('lessons for a weak topic of an exam', () => {
  const list = [c({ _id: '1', title: 'Squares', topic: 'Squares and Square Roots' }), c({ _id: '2', title: 'Cubes' })];
  assert.deepEqual(forTopic(list, 'square roots').map((l) => l._id), ['1']);
  assert.deepEqual(forTopic(list, ''), []);
});

test('live classes: the running one first, then the soonest; one that should have ended long ago is not coming', () => {
  const now = new Date('2026-12-26T10:00:00'), at = (h: number) => new Date(now.getTime() + h * 3600000).toISOString();
  const s = (_id: string, status: 'live' | 'scheduled', h: number) => ({ _id, title: _id, status, scheduledStartTime: at(h) });
  assert.deepEqual(liveNow([s('later', 'scheduled', 30), s('soon', 'scheduled', 2), s('on', 'live', -1), s('old', 'scheduled', -40), s('late', 'scheduled', -1)], now).map((x) => x._id), ['on', 'late', 'soon', 'later']);
});

test('page of the printed book: from three pages that agree', () => {
  assert.equal(bookPages([[8, 2], [11, 5], [14, 8]]), 6);
  assert.equal(bookPages([[8, 2], [11, 5], [14, 99]]), null);
  assert.equal(bookPages([]), null);
});

test('a Google file opens at its preview address', () => {
  const want = 'https://drive.google.com/file/d/ab_C-1/preview';
  for (const url of ['https://drive.google.com/file/d/ab_C-1/view?usp=sharing', 'https://drive.google.com/open?id=ab_C-1', want]) assert.equal(drivePreview(url), want);
  assert.equal(drivePreview('https://docs.google.com/presentation/d/x1/edit#slide=1'), 'https://docs.google.com/presentation/d/x1/preview');
});
test('the subject of a lesson is called as people call it', () => {
  const of = (name: string) => named([{ _id: 'a', title: 'T', type: 'Video', subject: { _id: 's', name } }])[0].subject!.name;
  assert.deepEqual(['Science_9', 'Physics IIT Alpha', 'BIO'].map(of), ['Science', 'Physics IIT Alpha', 'Biology']);
});
