import type { TopicPlace } from './topic-rules.ts';

/** `each`: every chosen part gets its own texts. `together`: one text about all of them. */
export type WriteForm = { from: 'book' | 'none'; tool: string; book: string; at: TopicPlace; parts: string[]; whole: boolean; how: 'each' | 'together'; count: string; questions: string; kind: string; level: string; minutes: string; quality: string; fresh: boolean };
/** Tools that can put several parts into one paper, and those that ask how many questions. */
export const JOINS = ['worksheet-mcq-generator', 'homework-creator', 'mock-test-builder', 'exam-question-paper-generator', 'smart-qa-practice-generator'], COUNTS = JOINS;
export const HAS_KIND = ['worksheet-mcq-generator', 'smart-qa-practice-generator'], HAS_LEVEL = ['smart-qa-practice-generator'], HAS_TIME = ['homework-creator', 'mock-test-builder'];
export const WHOLE = 'Whole chapter';

const together = (f: WriteForm) => f.how === 'together' && f.parts.length > 1 && JOINS.includes(f.tool);
/** What gets texts of its own. Nothing chosen means the whole chapter. */
export const targets = (f: WriteForm) => { const named = together(f) ? [f.parts.join(', ')] : f.parts; return f.whole || !f.parts.length ? [...named, WHOLE] : named; };
const number = (t: string, from: number, to: number) => /^\d+$/.test(t.trim()) && +t >= from && +t <= to;
export const howMany = (f: WriteForm) => (number(f.count, 1, 25) ? +f.count * targets(f).length : 0);
export function writeMistakes(f: WriteForm, subject = '') {
  const m: Partial<Record<'tool' | 'book' | 'subject' | 'topic' | 'cls' | 'board' | 'count' | 'questions' | 'minutes', string>> = {}, free = f.from === 'none';
  if (!f.tool) m.tool = 'Choose what to write.';
  if (!free && !f.book) m.book = 'Choose the book.';
  if (free && !f.at.board) m.board = 'Choose the board.';
  if (free && !f.at.cls) m.cls = 'Choose the class.';
  if (!f.at.subject) { if (free) m.subject = 'Choose the subject.'; } else if (subject) m.subject = subject;
  if (!f.at.topic) m.topic = 'Choose the chapter.';
  if (!number(f.count, 1, 25)) m.count = 'A number from 1 to 25.';
  if (COUNTS.includes(f.tool) && !number(f.questions, 1, 40)) m.questions = 'A number from 1 to 40.';
  if (free && HAS_TIME.includes(f.tool) && !number(f.minutes, 5, 300)) m.minutes = 'A number from 5 to 300.';
  return m;
}
/** What is sent. From a book the server does everything in one job. Without a book it answers only at the end, so every part is asked for by itself. */
export function writeCalls(f: WriteForm, all: string[], tool: string): { name: string; wanted: number; body: Record<string, unknown> }[] {
  const n = +f.count, asked = COUNTS.includes(f.tool) ? { questionCount: +f.questions, numberOfQuestions: +f.questions } : {}, where = { toolSlug: f.tool, toolName: tool, board: f.at.board, className: f.at.cls, subjectName: f.at.subject, topicName: f.at.topic, productCategory: f.at.product, qualityTier: f.quality, batchSize: n };
  const whole = { subtopicName: WHOLE, chapterScope: true, subTopics: all }, joined = { subtopicName: f.parts[0], subTopics: f.parts, combineSubtopics: true }, list = targets(f);
  if (f.from === 'book') {
    const some = together(f) ? (f.whole ? null : joined) : list.length > 1 ? { subtopicName: f.parts[0], subTopics: f.parts, expandSubtopics: true, includeWholeChapter: f.whole, combineSubtopics: false } : f.parts.length ? { subtopicName: f.parts[0] } : { ...whole, subtopicName: '' };
    const base = { ...where, bookId: f.book, useBookKnowledge: true, async: true, ...(COUNTS.includes(f.tool) && { extraParams: asked }) };
    return some ? [{ name: list.join(', '), wanted: n * list.length, body: { ...base, ...some } }] : [{ name: f.parts.join(', '), wanted: n, body: { ...base, ...joined } }, { name: WHOLE, wanted: n, body: { ...base, ...whole, subtopicName: '' } }];
  }
  const extraParams = { ...asked, ...(f.at.product && { productCategory: f.at.product }), ...(HAS_KIND.includes(f.tool) && { questionType: f.kind }), ...(HAS_LEVEL.includes(f.tool) && { difficulty: f.level }), ...(HAS_TIME.includes(f.tool) && { duration: +f.minutes }) };
  return list.map((name) => ({ name, wanted: n, body: { ...where, extraParams, forceGenerate: f.fresh, forceGenerateNew: f.fresh, ...(name === WHOLE ? whole : together(f) ? joined : { subtopicName: name }) } }));
}

export type Made = { savedCount?: number; failedCount?: number; batchSize?: number; failures?: string[]; cost?: { inr?: number }; mode?: string; bookTextUsed?: boolean; message?: string };
export type Sum = { saved: number; wanted: number; inr: number; failures: string[]; reused: number; noBook: boolean };
export const NOTHING: Sum = { saved: 0, wanted: 0, inr: 0, failures: [], reused: 0, noBook: false };
/** `part` is named before a failure when several parts are written. */
export const plus = (s: Sum, r: Made, wanted: number, part = ''): Sum => { const saved = Number(r.savedCount) || 0; return { saved: s.saved + saved, wanted: s.wanted + wanted, inr: s.inr + (Number(r.cost?.inr) || 0), failures: [...s.failures, ...(r.failures ?? []).map((x) => why(String(x), part))], reused: s.reused + (r.mode === 'random_retrieval' ? saved : 0), noBook: s.noBook || (saved > 0 && r.bookTextUsed === false) }; };
/** The reasons the server gives are for programmers. These are the ones somebody can do something about. */
export function why(text: string, part = '') {
  const bare = text.replace(/^slot \d+:\s*/i, '').trim(), words = /spending cap|monthly spend|billing\/spend/i.test(bare) ? 'The monthly limit for AI costs is reached. Raise it at Google, then try again.' : /api key|access_token|check gemini/i.test(bare) ? 'The key for the AI does not work. The server needs a new one.' : /busy|\b503\b|\b429\b|unavailable|rate.?limit/i.test(bare) ? 'The AI has too much to do. Wait two minutes and try again.' : !bare || /^unknown error$/i.test(bare) ? 'The AI sent nothing that can be used.' : bare;
  return part ? `${part}: ${words}` : words;
}
