import type { Tool } from './student-tools.ts';

/** The two kinds of practice stand on one page and share its choice. */
export const PRACTICE = ['smart-qa-practice-generator', 'mock-test-builder'];
export const WHOLE = 'whole';

export type Form = { board: string; track: string; grade: string; subject: string; topic: string; part: string; level: string; count: string; time: string };
export const EMPTY = { track: '', subject: '', topic: '', part: WHOLE, level: 'medium', count: '20', time: '30' };

/** What still has to be chosen, for the sentence under the button. */
export const missing = (f: Form): string => (!f.grade ? 'your class' : !f.subject ? 'a subject' : !f.topic ? 'a chapter' : '');

export const body = (tool: Tool, f: Form, seed: string) => {
  const whole = !f.part || f.part === WHOLE, asks = tool.more ?? [];
  return {
    toolType: tool.id, board: f.board, gradeLevel: f.grade, subject: f.subject, topic: f.topic, subTopic: whole ? '' : f.part, chapterScope: whole, productCategory: f.track, uniqueSeed: seed,
    ...(asks.includes('level') || asks.includes('mixed') ? { difficulty: f.level } : {}), ...(asks.some((a) => a !== 'time') ? { questionCount: asks.includes('count') ? f.count : '20' } : {}), ...(asks.includes('time') ? { duration: f.time } : {}),
  };
};

const plain = (t: string) => t.toLowerCase().replace(/^\s*(?:chapter|unit)?\s*\d+(?:\.\d+)*\s*[-.:–)]*\s*/, '').replace(/[^\p{L}\p{N}]+/gu, '');
/** A link says "Friction", the list says "Chapter 8: Friction". */
export const findIn = (options: string[], wanted: string | null) => (wanted ? options.find((o) => o === wanted) ?? options.find((o) => plain(o) === plain(wanted)) ?? '' : '');

const FIRST = 'Ready now', LATER = 'Not ready: the AI writes it, which takes longer';
/** Chapters that have a finished text first. `done`: those chapters, when the server says it. */
export function byReady(topics: string[], done?: string[]) {
  const option = (value: string) => ({ value, label: value }), is = (t: string) => Boolean(findIn(done ?? [], t));
  if (!topics.some(is)) return topics.map(option);
  return [...topics.filter(is).map((t) => ({ ...option(t), group: FIRST })), ...topics.filter((t) => !is(t)).map((t) => ({ ...option(t), group: LATER }))];
}
