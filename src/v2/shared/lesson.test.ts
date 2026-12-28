import assert from 'node:assert/strict';
import { test } from 'node:test';
import { homeworkFiles, inOrder, kindOf, typeGroups, type Content } from './lesson.ts';

test('files of a homework: each once, empty ones left out', () => {
  assert.deepEqual(homeworkFiles({ fileUrl: '/a', fileUrls: ['/a', '', '/b'] }), ['/a', '/b']);
  assert.deepEqual(homeworkFiles({}), []);
});

test('a record with emptied fields does not break the list', () => {
  const bare = { _id: '1', title: 'A', type: 'Video', fileUrl: null, chapter: null, topic: null, subject: null } as unknown as Content, whole = { ...bare, _id: '2', title: 'B', chapter: '2', topic: 'Force' } as Content;
  assert.equal(kindOf(bare), 'none'); assert.equal(inOrder([bare, { ...bare, _id: '3' }]).length, 2); assert.equal(inOrder([whole, bare]).length, 2); assert.equal(typeGroups([whole, bare], () => '').length > 0, true);
});
