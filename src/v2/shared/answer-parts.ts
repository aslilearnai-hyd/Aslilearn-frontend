import { markMcqOptions } from '../../lib/mcq-correct.ts';

/** An answer of an AI tool, cut into parts. Every tool gives the same few kinds, so one viewer draws them all. */
export type Ask = { text: string; options: { text: string; right: boolean }[]; many: boolean; answer: string; why: string; pairs: { left: string; right: string }[]; image: string; marks: number };
export type Term = { name: string; text: string };
export type Part = { title: string; /** For whom wants to know more: closed at first. */ more?: boolean } & (
  | { kind: 'text'; text: string }
  | { kind: 'list' | 'steps'; items: string[] }
  | { kind: 'terms'; terms: Term[] }
  | { kind: 'cards'; cards: { front: string; back: string }[] }
  | { kind: 'asks'; asks: Ask[] });
export type Answer = { title: string; parts: Part[] };
/** What the server sends: the text, and the same in fields. */
export type Sent = { content?: string; rawData?: unknown };
export type Read = (content: string, raw: unknown) => Answer | null;
export const more = { more: true };
export const field = (raw: unknown, ...names: string[]) => {
  const o = (raw ?? {}) as Record<string, unknown>;
  return names.map((n) => o[n]).find((v) => (Array.isArray(v) ? v.length : v));
};
/** "4. Section A: MCQs" → "MCQs". */
export const bare = (title: string) => title.replace(/^(?:\d+\.\s*)?section\s+[a-z]\s*[-–—:]\s*/i, '');

/** Some saved lists were made one text by the server: "…a smooth one.,When two…". Nobody writes a point and a comma like this. */
const GLUED = /([.!?।]),(?=\p{L})/gu;
/** The marks of a text file (bold, headings, quotes) are not for reading. Tables keep their bars: the viewer draws them. */
const clean = (v: unknown) => String(v ?? '').replace(GLUED, '$1\n').replace(/\*\*(.+?)\*\*/gs, '$1').replace(/^[ \t]*(?:#{1,6}[ \t]+|>[ \t]?)/gm, '').trim();
const many = (v: unknown): string[] => (Array.isArray(v) ? v.map(clean) : clean(v).split(/\n+/)).map((line) => line.replace(/^\s*(?:[-•*]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
/** A list out of the raw data. The server saved some of them as one text. */
export const listed = (v: unknown): string[] | undefined => (Array.isArray(v) ? v : v ? many(v) : undefined);
/** How far two texts say the same: capitals, points and spaces do not count. */
const same = (a: string, b: string) => { const bare = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); return bare(a) === bare(b); };

type More = { more?: boolean };
export const text = (title: string, value: unknown, more?: More): Part => ({ title, kind: 'text', text: clean(value), ...more });
export const list = (title: string, value: unknown, more?: More): Part => ({ title, kind: 'list', items: [...new Set(many(value))], ...more });
export const steps = (title: string, value: unknown): Part => ({ title, kind: 'steps', items: many(value) });
/** "Drag: friction in air" is a name with its meaning. Without a name only the text stands there. */
export const terms = (title: string, rows: { name?: string; term?: string; text?: string; definition?: string; explanation?: string; formula?: string; note?: string }[]): Part => ({
  title, kind: 'terms', terms: rows.map((r) => {
    let name = clean(r.name ?? r.term), body = [r.text ?? r.definition ?? r.explanation ?? r.formula, r.note].map(clean).filter(Boolean).join('\n');
    if (!body || same(name, body)) { body = body || name; name = ''; }
    const cut = !name && /^([^:$—]{2,60})\s*(?::|—)\s+(.+)$/s.exec(body);
    return cut ? { name: cut[1].trim(), text: cut[2].trim() } : { name, text: body };
  }).filter((t) => t.text),
});

type Loose = { question?: string; options?: string[]; answer?: string; explanation?: string; marks?: number | null; matchPairs?: { left: string; right: string }[]; imageUrl?: string };
/** One question. The server also sends "What is drag? — Friction in air." as one line. */
export function ask(q: string | Loose): Ask {
  const row: Loose = typeof q === 'string' ? { question: q } : q;
  let words = clean(row.question).replace(/^(?:Q\s*)?\d{1,2}[.)]\s+/i, ''), answer = clean(row.answer).replace(/^answer\s*:\s*/i, '');
  const cut = !answer && /^(.+?)\s+—\s+(.+)$/s.exec(words);
  if (cut) [words, answer] = [cut[1], cut[2].replace(/^answer\s*:\s*/i, '')];
  const marked = markMcqOptions((row.options ?? []).map((o) => clean(o).replace(/^\(?([A-Da-d])[).:]\s*/, (_, l: string) => `${l.toUpperCase()}) `)).filter(Boolean), answer.replace(/^\(?([A-D])[).:]\s*/, '$1) '));
  const options = marked.options.map((o) => ({ text: o.text, right: o.correct }));
  if (options.length && !options.some((o) => o.right)) { // only the letter, or the words written a little differently
    const letter = /^\(?([A-D])\)?\.?$/i.exec(answer)?.[1], at = letter ? 'ABCD'.indexOf(letter.toUpperCase()) : options.findIndex((o) => same(o.text, answer.replace(/^[A-D]\)\s*/, '')));
    if (options[at]) options[at].right = true;
  }
  return { text: words, options, many: marked.multiCorrect, answer: answer.replace(/^[A-D]\)\s*/, ''), why: clean(row.explanation), pairs: row.matchPairs ?? [], image: clean(row.imageUrl), marks: Number(row.marks) || 0 };
}
export const asks = (title: string, rows: (string | Loose)[]): Part => ({ title, kind: 'asks', asks: rows.map(ask).filter((a) => a.text) });
export const cards = (title: string, rows: { front: string; back: string }[]): Part => ({ title, kind: 'cards', cards: rows.map(({ front, back }) => ({ front: clean(front), back: clean(back) })).filter((c) => c.front && c.back) });

/** A line of the answer list, "Q3. True (…)" or "A2. …", for a question that came without its own answer. */
export function withKey(groups: Part[], key: string): Part[] {
  const lines = clean(key).split(/\n+/).map((line) => /^(?:Q\s*)?([A-G])?\s*(\d{1,2})[.)]\s*(.+)$/i.exec(line.trim())).filter((m) => m !== null);
  let n = 0;
  return groups.map((part, g) => (part.kind !== 'asks' ? part : {
    ...part,
    asks: part.asks.map((a, i) => {
      n += 1;
      if (a.answer) return a;
      const line = lines.find((m) => (m[1] ? m[1].toUpperCase() === 'ABCDEFG'[g] && Number(m[2]) === i + 1 : Number(m[2]) === n));
      return line ? { ...a, answer: line[3] } : a;
    }),
  }));
}

/** The groups of a mock test come mixed from the server: open questions under "MCQs". Its two real kinds are choosing and writing. */
export function byKind(groups: Part[]): Part[] {
  const every = groups.flatMap((p) => (p.kind === 'asks' ? p.asks : []));
  return [{ title: 'Choose the answer', kind: 'asks', asks: every.filter((a) => a.options.length) }, { title: 'Write the answer', kind: 'asks', asks: every.filter((a) => !a.options.length) }];
}

const empty = (p: Part) => !(p.kind === 'text' ? p.text : p.kind === 'terms' ? p.terms.length : p.kind === 'cards' ? p.cards.length : p.kind === 'asks' ? p.asks.length : p.items.length);
const said = (p: Part) => (p.kind === 'text' ? p.text : p.kind === 'list' || p.kind === 'steps' ? p.items.join(' ') : '');
/** The server sometimes puts one question in two groups. */
function once(parts: Part[]): Part[] {
  const asked: string[] = [];
  return parts.map((p) => (p.kind !== 'asks' ? p : { ...p, asks: p.asks.filter((a) => !asked.some((t) => same(t, a.text)) && asked.push(a.text)) }));
}
/** Without the empty parts, and without one that says the same as an earlier one. */
export const answer = (title: string, all: Part[], parts = once(all)): Answer => ({
  title: clean(title),
  parts: parts.filter((p, i) => !empty(p) && !(said(p) && parts.slice(0, i).some((q) => said(q) && same(said(q), said(p))))),
});

/** The whole answer as plain text, for copying and for a Word file. `line` turns formulas into words. */
export function lines(a: Answer, line: (t: string) => string = (t) => t): { kind: 'title' | 'head' | 'text'; text: string }[] {
  const out: { kind: 'title' | 'head' | 'text'; text: string }[] = [{ kind: 'title', text: line(a.title) }], solved: string[] = [];
  const say = (t: string) => t.split(/\n+/).filter(Boolean).forEach((one) => out.push({ kind: 'text', text: line(one) }));
  let n = 0;
  for (const p of a.parts) {
    out.push({ kind: 'head', text: line(p.title) });
    if (p.kind === 'text') say(p.text);
    else if (p.kind === 'terms') p.terms.forEach((t) => say(t.name ? `${t.name}: ${t.text}` : t.text));
    else if (p.kind === 'cards') p.cards.forEach((c, i) => say(`${i + 1}. ${c.front}\n${c.back}`));
    else if (p.kind === 'asks') p.asks.forEach((q) => {
      n += 1;
      say(`${n}. ${q.text}`);
      q.options.forEach((o, k) => say(`${'ABCDEFGHIJ'[k]}) ${o.text}`));
      q.pairs.forEach((r, k) => say(`${k + 1}. ${r.left}   |   ${'abcdefghij'[k]}. ${r.right}`));
      const right = q.options.flatMap((o, k) => (o.right ? [`${'ABCDEFGHIJ'[k]}) ${o.text}`] : [])).join(', ') || q.answer;
      if (right) solved.push(`${n}. ${right}${q.why ? ` (${q.why})` : ''}`);
    });
    else p.items.forEach((item, i) => say(p.kind === 'steps' ? `${i + 1}. ${item}` : `• ${item}`));
  }
  if (solved.length) { out.push({ kind: 'head', text: 'Answers' }); solved.forEach(say); }
  return out;
}

/** The same as a table: one line for each question, card, word or sentence. */
export function rows(a: Answer, line: (t: string) => string = (t) => t): string[][] {
  const most = Math.max(0, ...a.parts.flatMap((p) => (p.kind === 'asks' ? p.asks.map((q) => q.options.length) : [])));
  const pad = (texts: string[]) => [...texts, ...Array<string>(most - texts.length).fill('')], none = pad([]);
  const body = a.parts.flatMap((p) => {
    const row = (text: string, answer = '', options = none, why = '', marks = '') => [p.title, text, ...options, answer, why, marks].map(line);
    if (p.kind === 'text') return p.text.split(/\n+/).filter(Boolean).map((t) => row(t));
    if (p.kind === 'terms') return p.terms.map((t) => (t.name ? row(t.name, t.text) : row(t.text)));
    if (p.kind === 'cards') return p.cards.map((c) => row(c.front, c.back));
    if (p.kind !== 'asks') return p.items.map((t) => row(t));
    return p.asks.map((q) => row(
      [q.text, ...q.pairs.map((r) => `${r.left} | ${r.right}`)].join('\n'), q.options.filter((o) => o.right).map((o) => o.text).join('; ') || q.answer,
      pad(q.options.map((o) => o.text)), q.why, q.marks ? String(q.marks) : '',
    ));
  });
  return [['Part', 'Text', ...none.map((_, i) => `Option ${'ABCDEFGHIJ'[i]}`), 'Answer', 'Why', 'Marks'], ...body];
}
