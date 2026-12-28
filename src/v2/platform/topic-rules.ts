/** The chapters the AI tools know: class → subject → chapter → parts of the chapter. */
export type TopicTree = Record<string, Record<string, Record<string, string[]>>>;
/** Where something belongs. Empty means: not chosen, for a part: the whole chapter. */
export type TopicPlace = { board: string; product: string; cls: string; subject: string; topic: string; part: string };
export const NOWHERE: TopicPlace = { board: '', product: '', cls: '', subject: '', topic: '', part: '' };

const inOrder = (words: string[]) => [...words].sort((a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' }));
/** What can be chosen at every step. Chapters and parts keep the order of the server, which is the order of the book. */
export function choicesAt(tree: TopicTree | null | undefined, at: TopicPlace) {
  const subjects = tree?.[at.cls] ?? {}, topics = subjects[at.subject] ?? {};
  return { classes: inOrder(Object.keys(tree ?? {})), subjects: inOrder(Object.keys(subjects)), topics: Object.keys(topics), parts: topics[at.topic] ?? [] };
}
const STEPS = ['board', 'product', 'cls', 'subject', 'topic', 'part'] as const;
export type Step = (typeof STEPS)[number];
/** A new choice empties everything below it. */
export function choose(at: TopicPlace, step: Step, value: string): TopicPlace {
  const below = STEPS.slice(STEPS.indexOf(step) + 1);
  return { ...at, ...Object.fromEntries(below.map((s) => [s, ''])), [step]: value };
}

/** One part of a chapter, as it is stored. `label` ("Chapter 1") stands in front of the stored name of the chapter. */
export type TopicRow = { _id: string; board: string; productCategory?: string; classLabel: string; subject: string; label?: string; topicName: string; subTopic: string };
/** Every subject that has chapters, class by class. */
export const subjectsOf = (tree?: TopicTree | null) => inOrder(Object.keys(tree ?? {})).flatMap((cls) => inOrder(Object.keys(tree![cls])).map((subject) => { const topics = Object.values(tree![cls][subject]); return { cls, subject, chapters: topics.length, parts: topics.reduce((n, t) => n + t.length, 0) }; }));
/** The rows of a subject as chapters, in the order the server sends them. A chapter that another product lends stands apart. */
export function chaptersOf(rows: TopicRow[]) {
  const map = new Map<string, { key: string; name: string; from: string; rows: TopicRow[] }>();
  for (const r of rows) { const from = r.productCategory ?? '', key = `${from}|${r.topicName}`; map.set(key, map.get(key) ?? { key, name: r.topicName, from, rows: [] }); map.get(key)!.rows.push(r); }
  return [...map.values()];
}
/** How many parts "delete all" takes. As on the server: ALPHA also owns what has no product; borrowed chapters stay. */
export const goesWith = (chapters: { from: string; rows: unknown[] }[], product: string) => chapters.filter((c) => c.from === product || (product === 'ALPHA' && !c.from)).reduce((n, c) => n + c.rows.length, 0);
export const tidy = (text: string) => text.trim().replace(/\s+/g, ' ');
export const linesOf = (text: string) => [...new Set(text.split('\n').map(tidy).filter(Boolean))];
export type ChapterDraft = { name: string; parts: Record<string, string>; gone: string[]; more: string };
export type TopicCall = { method: 'POST' | 'PUT' | 'DELETE'; id?: string; body?: Record<string, unknown> };
/** What must be sent to turn the stored chapter into the draft. First out, then new names, then new parts: so a free name can be used again. */
export function chapterCalls(rows: TopicRow[], draft: ChapterDraft, place: Pick<TopicPlace, 'board' | 'product' | 'cls' | 'subject'>): TopicCall[] {
  const name = tidy(draft.name), stay = rows.filter((r) => !draft.gone.includes(r._id)), label = rows[0]?.label ?? '';
  // a name that no longer starts with the label gives the label up: the server would put it in front again
  const keeps = label && name.startsWith(`${label} - `) ? label : '';
  const changed = stay.flatMap((r) => { const part = tidy(draft.parts[r._id] ?? r.subTopic), body = { ...(name !== r.topicName && { topicName: name, label: keeps }), ...(part !== r.subTopic && { subTopic: part }) }; return Object.keys(body).length ? [{ method: 'PUT' as const, id: r._id, body }] : []; });
  const more = linesOf(draft.more).filter((m) => !stay.some((r) => tidy(draft.parts[r._id] ?? r.subTopic) === m));
  return [...rows.filter((r) => draft.gone.includes(r._id)).map((r) => ({ method: 'DELETE' as const, id: r._id })), ...changed,
    ...(more.length ? [{ method: 'POST' as const, body: { board: place.board, productCategory: place.product, classLabel: place.cls, subject: place.subject, label: keeps, topicName: name, subTopics: more } }] : [])];
}
export function chapterProblems(rows: TopicRow[], draft: ChapterDraft) {
  const stay = rows.filter((r) => !draft.gone.includes(r._id));
  return { name: tidy(draft.name) ? '' : 'Write the name.', more: stay.length || linesOf(draft.more).length ? '' : 'A chapter needs at least one part.', parts: Object.fromEntries(stay.filter((r) => !tidy(draft.parts[r._id] ?? r.subTopic)).map((r) => [r._id, 'Write the name, or take the part out.'])) as Record<string, string> };
}
