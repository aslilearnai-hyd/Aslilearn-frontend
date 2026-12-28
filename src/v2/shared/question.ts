/** A question of an exam or a quiz: what the server saves, and which options an answer means. */
export type Kind = 'text' | 'mcq' | 'multiple' | 'integer' | 'assertion_reason' | 'match_following';
export type Choice = string | { _id?: string; text?: string; isCorrect?: boolean };
export type Cell = { key?: string; text?: string };
export type Question = {
  _id: string; questionText: string; questionImage?: string | null; questionType: Kind; options?: Choice[]; marks: number; negativeMarks?: number;
  subject?: string; chapter?: string; difficulty?: string; conceptType?: string; sectionHeading?: string; sharedMatterText?: string; assertionText?: string; reasonText?: string;
  matchColumnI?: Cell[]; matchColumnII?: Cell[]; correctAnswer?: unknown; explanation?: string;
};
export type Answer = string | string[];
export type Answers = Record<string, Answer>;

export const KINDS: Record<Kind, { name: string; how: string }> = {
  text: { name: 'Short answer', how: 'Write your answer.' },
  mcq: { name: 'One right answer', how: 'Choose one answer.' }, multiple: { name: 'More than one right answer', how: 'Choose every answer that is right.' },
  integer: { name: 'Answer is a number', how: 'Write the number.' }, assertion_reason: { name: 'Assertion and reason', how: 'Read both lines, then choose one answer.' },
  match_following: { name: 'Match the columns', how: 'Match the two columns, then choose one answer.' },
};
export const kindOf = (q: Pick<Question, 'questionType'>) => KINDS[q.questionType] ?? KINDS.mcq;

/** The letters before the answers to choose from. */
export const LETTERS = 'ABCDEFGHIJ';
export const isGiven = (a: Answer | undefined) => (Array.isArray(a) ? a.length > 0 : Boolean(a?.trim()));
const textOf = (o: Choice) => (typeof o === 'string' ? o : o.text ?? '').trim();
/** What a chosen option is saved as: its words. The server tells options apart by them; only two options with the same words, or one without, need the id. */
export function choices(q: Pick<Question, 'options'>): { text: string; value: string }[] {
  const all = (q.options ?? []).map((o) => ({ text: textOf(o), id: typeof o === 'string' ? '' : o._id ?? '' }));
  return all.map(({ text, id }) => ({ text, value: !text || all.filter((o) => o.text === text).length > 1 ? id || text : text }));
}
/** The answer after a tap on an option. */
export const pick = (q: Pick<Question, 'questionType'>, now: Answer | undefined, value: string): Answer => {
  if (q.questionType !== 'multiple') return value;
  const list = Array.isArray(now) ? now : now ? [now] : [];
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
};
/** What is written as one number, or null: '-', '1/2' and '4 cm' are none, and the server would count them as wrong. */
export function asNumber(typed: string): string | null {
  const n = typed.trim().replace(/^[−–]/, '-');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(n) ? n : null;
}

/** Words without what only changes how they look: dollar signs, spaces, big letters. */
export const same = (s: unknown) => String(s ?? '').replace(/\$+|\\[,;:! ]|\\(?:left|right|displaystyle)|\s+/g, '').replace(/[.;]+$/, '').toLowerCase();
/** The place of the option an answer means, or -1. In the order of the server: its words, its id, its letter, its place. */
function placeOf(q: Pick<Question, 'options'>, answer: unknown): number {
  const all = (q.options ?? []).map((o) => ({ text: textOf(o), id: typeof o === 'string' ? '' : o._id ?? '' })), a = answer as { text?: string; label?: string; _id?: string } | null;
  const said = String((a && typeof a === 'object' ? a.text ?? a.label ?? a._id : a) ?? '').trim();
  if (!said) return -1;
  const [, named, number] = /^(?:option\s*)?(?:([a-z])|(\d+))$/i.exec(said) ?? [], n = Number(number);
  const ways = [
    () => all.findIndex((o) => o.text === said), () => all.findIndex((o) => o.text && same(o.text) === same(said)), () => all.findIndex((o) => o.id === said),
    () => (named ? named.toLowerCase().charCodeAt(0) - 97 : -1),
    () => (number ? (/^option/i.test(said) ? [n - 1, n] : [n, n - 1]).find((i) => all[i]) ?? -1 : -1),
  ];
  return ways.map((way) => way()).find((i) => all[i]) ?? -1;
}
const places = (q: Pick<Question, 'options'>, answer: unknown) => (Array.isArray(answer) ? answer : [answer]).map((a) => placeOf(q, a));
/** The places of the options that an answer means. */
export const chosen = (q: Pick<Question, 'options'>, answer: unknown) => [...new Set(places(q, answer))].filter((i) => i >= 0).sort((a, b) => a - b);
/** The places of the right options. The saved answer counts when all of it names options; if not, the ticks at the options do. */
export function rightOnes(q: Pick<Question, 'options' | 'correctAnswer'>): number[] {
  const ticked = (q.options ?? []).flatMap((o, i) => (typeof o !== 'string' && o.isCorrect ? [i] : []));
  const said = [q.correctAnswer].flat().filter((a) => a !== null && a !== undefined && a !== ''), named = places(q, said).filter((i) => i < 0 || textOf(q.options![i])); // the server skips an option without words
  return (!named.length || named.includes(-1)) && ticked.length ? ticked : chosen(q, said);
}

/** How an answer turned out. */
export type Status = 'right' | 'wrong' | 'left';
/** Whether an answer is right, where the server did not keep it. */
export function judge(q: Question, yours: Answer | undefined): Status {
  if (!isGiven(yours)) return 'left';
  if (q.questionType === 'integer') return Number(yours) === Number(q.correctAnswer) ? 'right' : 'wrong';
  if (q.questionType === 'text' || !q.options?.length) return same(yours) === same(q.correctAnswer) ? 'right' : 'wrong';
  const right = rightOnes(q);
  return right.length && String(chosen(q, yours)) === String(right) ? 'right' : 'wrong';
}
