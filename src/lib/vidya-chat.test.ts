import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conversationPayload, readVidyaReply } from './vidya-chat.ts';

const stream = (chunks: string[]) => new Response(new ReadableStream({ start(c) { chunks.forEach((t) => c.enqueue(new TextEncoder().encode(t))); c.close(); } }), { headers: { 'content-type': 'text/event-stream' } });

test('a streamed reply grows, starts again after "reset" and ends with the whole answer', async () => {
  const seen: string[] = [];
  const last = await readVidyaReply(stream(['event: delta\ndata: {"text":"Fri', 'c"}\n\nevent: reset\ndata: {}\n\nevent: delta\ndata: {"text":"Drag"}\n\n', 'event: done\ndata: {"message":"Drag is friction."}\n\n']), (t) => seen.push(t));
  assert.deepEqual([seen, last.message], [['Fric', '', 'Drag'], 'Drag is friction.']);
});
test('a stream that stops half way is an error, and so is an error of the server', async () => {
  await assert.rejects(readVidyaReply(stream(['event: delta\ndata: {"text":"a"}\n\n']), () => {}), /interrupted/);
  await assert.rejects(readVidyaReply(stream(['event: error\ndata: {"message":"Busy"}\n\n']), () => {}), /Busy/);
});
test('a very long talk is shortened, a short one is not', () => {
  const long = conversationPayload([{ role: 'user', content: 'x'.repeat(200000) }, { role: 'system', content: 'no' }]);
  assert.equal(long.length, 1); assert.ok(long[0].content.length < 121000);
  assert.deepEqual(conversationPayload([{ role: 'user', content: 'hi' }]), [{ role: 'user', content: 'hi' }]);
});
