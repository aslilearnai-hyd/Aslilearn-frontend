import { cleanCurriculumLabel as clean, mappingStatusReason, type MappingGate, type MappingStatusLike } from '../../lib/book-curriculum-status.ts';
import type { Tone } from '../lib/dates.ts';
import { plural } from '../lib/text.ts';

export type Mapping = MappingStatusLike & {
  coverage?: number; mappedTopics?: number; totalTopics?: number; curriculumTopics?: number; chunkCount?: number; formulaHeldBackChunks?: number; mappingGapSubtopics?: number;
  mathQa?: { applicable?: boolean; flaggedSections?: number; flaggedKeys?: string[]; samples?: { sectionKey: string; title?: string; snippet?: string; hits?: Record<string, number> }[] } | null;
  subtopicCoverage?: { aiSubtopicId: string; aiTopicKey: string; status: 'mapped' | 'not_covered_by_source' | 'mapping_gap'; manual?: boolean }[];
};
export type Book = {
  _id: string; title: string; sourceTitle?: string; board: string; class: string; subject: string; productCategory?: string; source: string; contentId?: string;
  processingStatus: string; processingError?: string; ocrUnreadablePages?: number[]; chunkCount?: number; generationStats?: { totalGenerations?: number }; curriculumMapping?: Mapping;
  indexProgress?: { label?: string; percent?: number }; lastIndexedAt?: string | null; createdAt?: string;
};
export type Part = { aiSubtopicId: string; name: string; number?: string; chunkCount: number; assets: Record<string, number> };
export type Chapter = { aiTopicKey: string; topicName: string; topicNumber?: string; topicLevelChunks: number; subtopics: Part[] };
export type Section = {
  sectionKey: string; level: number; kind?: string; number?: string; title?: string; chapterTitle?: string; pageStart?: number | null; pageEnd?: number | null; wordCount?: number; preview?: string;
  aiTopicKey?: string; aiSubtopicId?: string; aiSubtopicName?: string; mappingStatus?: string; mappingMethod?: string;
};
export type MapAnswer = {
  mapping: Mapping; curriculum: Chapter[]; sections: Section[]; pipeline?: { needsReindex?: boolean; needsRemap?: boolean }; formulaOkKeys?: string[]; embeddingHealth?: { hashFallback?: boolean; embedded?: number; total?: number } | null;
  auditLog?: { action: string; sectionKey?: string; after?: Record<string, unknown> | null; actor?: string; at?: string }[];
};
export type Piece = { chunkIndex: number; chapter: string; contentPreview: string; chunkLabel?: string; sourcePageStart?: number | null; sourcePageEnd?: number | null; qualityState?: 'held_back' | 'flagged_served' | 'clean'; textLost?: boolean };

/** Places with damaged formulas. The server describes only the first twelve, and names them all. */
export function damaged({ mapping, sections }: Pick<MapAnswer, 'mapping' | 'sections'>) {
  const told = mapping.mathQa?.samples ?? [], more = (mapping.mathQa?.flaggedKeys ?? []).filter((k) => !told.some((s) => s.sectionKey === k));
  return [...told, ...sections.filter((s) => more.includes(s.sectionKey)).map((s) => ({ sectionKey: s.sectionKey, title: sectionName(s), snippet: s.preview, hits: undefined }))];
}
/** What reading and sorting cost. Measured: one whole maths book ₹30 (17 Dec 2026). */
export const COST = 'The AI helps, and that costs money: mostly little, up to about ₹30 for a thick maths or science book. Scanned pages cost about ₹0.15 to ₹0.40 each.';
export const isBusy = (b: Pick<Book, 'processingStatus'>) => b.processingStatus === 'pending' || b.processingStatus === 'processing';
export type State = { id: string; words: string; tone: Tone };
const MATCH: Record<string, [string, Tone]> = {
  ready: ['Ready', 'ok'], needs_review: ['Needs a look', 'warn'], formula_check: ['Formulas to check', 'warn'], unmapped: ['No chapter fits', 'bad'],
  no_curriculum: ['Chapters are missing in the app', 'warn'], not_mapped: ['Not sorted yet', 'info'], mapping_failed: ['Sorting failed', 'bad'],
};
/** One word for a book: first if it could be read, then how well its text is sorted into the chapters. */
export function stateOf(b: Book): State {
  if (isBusy(b)) return { id: 'busy', words: 'Being read', tone: 'info' };
  if (b.processingStatus === 'failed') return { id: 'failed', words: 'Could not be read', tone: 'bad' };
  if (b.processingStatus === 'needs_ocr') return { id: 'scan', words: 'Only pictures of pages', tone: 'warn' };
  const id = mappingStatusReason(b.curriculumMapping) === 'formula_check' ? 'formula_check' : b.curriculumMapping?.status ?? 'not_mapped', [words, tone] = MATCH[id] ?? [id, 'info'];
  return { id, words, tone };
}

const first = (text = '') => +(text.match(/\d+/)?.[0] ?? 0);
const CHECKS: Record<string, { good: string; bad: (detail: string) => string }> = {
  chapters: { good: 'Every chapter of the book is known in the app', bad: (d) => `Only ${d.match(/\d+\/\d+/)?.[0].replace('/', ' of ') ?? 'some'} chapters of the book are known in the app` },
  subtopics: { good: 'All lesson text belongs to a part of a chapter', bad: (d) => `${plural(first(d), 'piece')} of lesson text ${first(d) === 1 ? 'belongs' : 'belong'} to no part of a chapter` },
  review: { good: 'No text waits for you', bad: (d) => `${plural(first(d), 'piece')} of text ${first(d) === 1 ? 'waits' : 'wait'} for you. The AI does not use ${first(d) === 1 ? 'it' : 'them'} yet` },
  empty_subtopics: { good: 'No part of a chapter was forgotten', bad: (d) => `${plural(first(d), 'part')} of a chapter ${first(d) === 1 ? 'has' : 'have'} no text, although the book seems to teach ${first(d) === 1 ? 'it' : 'them'}` },
  retrieval: { good: 'All text stays inside its chapter', bad: () => 'Some text stands under another chapter than its own' },
  math_qa: { good: 'The formulas look right', bad: (d) => `${plural(first(d), 'place')} with damaged formulas` },
};
/** The checks of the server in plain words. A new one that is not known here shows as the server says it. */
export const checkWords = (g: MappingGate) => { const c = CHECKS[g.key]; return !c ? [g.label, g.detail].filter(Boolean).join(': ') : g.pass ? c.good : c.bad(g.detail ?? ''); };

export const partName = (p: Pick<Part, 'number' | 'name'>) => { const n = (p.number ?? '').trim(), name = clean(p.name).trim(); return n && !name.startsWith(n) ? `${n} ${name}` : name; };
export const chapterName = (c: Pick<Chapter, 'topicNumber' | 'topicName'>) => partName({ number: c.topicNumber && `${c.topicNumber}.`, name: c.topicName });
export const pages = (from?: number | null, to?: number | null) => (from == null ? '' : to != null && to !== from ? `pages ${from} to ${to}` : `page ${from}`);
/** A heading that only repeats its chapter says nothing: then the first words of the text stand there. */
export function sectionName(s: Pick<Section, 'number' | 'title' | 'chapterTitle' | 'preview'>) {
  const title = clean(s.title).trim(), says = title && title.toLowerCase() !== clean(s.chapterTitle).trim().toLowerCase(), start = (s.preview ?? '').split(/\s+/).slice(0, 9).join(' ');
  return says ? [s.number, title].filter(Boolean).join(' ') : start ? `“${start}…”` : title || 'No heading';
}
/** "Ch 1 › 1.2 Speed · part 2 of 3" as the server writes it, without what says nothing. */
export const pieceName = (p: Pick<Piece, 'chunkLabel' | 'chapter'>) => (p.chunkLabel || p.chapter || 'Text').replace(/^Ch (?=\d)/, 'Chapter ').replace(/ · part 1 of 1$/, '').replace(/ [›·] /g, ', ');
/** Sections that wait for a person: the rule of the old mapping window. Short ones have nothing to sort; exercises and introductions belong to the whole chapter. */
export const toCheck = (sections: Section[]) => sections.filter((s) => s.level > 0 && (s.wordCount ?? 0) >= 25 && (s.mappingStatus === 'unmapped' || s.mappingStatus === 'needs_review'
  || (s.level >= 2 && !s.kind && !s.aiSubtopicId && !['rejected', 'reviewed'].includes(s.mappingStatus ?? '') && !['intro_section', 'intro_child'].includes(s.mappingMethod ?? ''))));

export type Line = { id: string; chapter: Chapter; part?: Part; name: string; count: number; state: 'full' | 'gap' | 'absent'; /** Marked by a person, so it can be undone. */ byHand?: boolean };
/** All parts of the chapters this book teaches. Chapters of another book (volume 2) stay away; when none is known, all are shown. */
export function linesOf({ mapping, curriculum }: Pick<MapAnswer, 'mapping' | 'curriculum'>): Line[] {
  const cover = new Map((mapping.subtopicCoverage ?? []).map((c) => [String(c.aiSubtopicId), c])), known = new Set((mapping.subtopicCoverage ?? []).map((c) => c.aiTopicKey));
  for (const c of curriculum) if (c.topicLevelChunks || c.subtopics.some((p) => p.chunkCount)) known.add(c.aiTopicKey);
  return curriculum.filter((c) => !known.size || known.has(c.aiTopicKey)).flatMap((chapter) => [
    ...(chapter.topicLevelChunks ? [{ id: chapter.aiTopicKey, chapter, name: 'Whole chapter', count: chapter.topicLevelChunks, state: 'full' as const }] : []),
    ...chapter.subtopics.map((part) => ({ id: part.aiSubtopicId, chapter, part, name: partName(part), count: part.chunkCount, state: part.chunkCount ? 'full' as const : cover.get(part.aiSubtopicId)?.status === 'not_covered_by_source' ? 'absent' as const : 'gap' as const, byHand: cover.get(part.aiSubtopicId)?.manual })),
  ]);
}
/** Where a section can go, as choices. The value says which kind of place it is. */
export const places = (curriculum: Chapter[]) => curriculum.flatMap((c) => { const group = chapterName(c); return [{ value: `topic:${c.aiTopicKey}`, label: `Whole chapter: ${group}`, group }, ...c.subtopics.map((p) => ({ value: `sub:${p.aiSubtopicId}`, label: partName(p), group }))]; });
export const placeOf = (s: Section) => (s.aiSubtopicId ? `sub:${s.aiSubtopicId}` : s.aiTopicKey ? `topic:${s.aiTopicKey}` : '');
export const placeBody = (value: string) => (value.startsWith('sub:') ? { aiSubtopicId: value.slice(4) } : { aiTopicKey: value.slice(6) });

const DONE: Record<string, string> = { map: 'Sorted by hand', reject: 'Left out', clear: 'The app decides again', formula_ok: 'Formulas are right', formula_ok_cleared: 'Formulas marked again', subtopic_coverage: 'Part of a chapter', remap: 'Sorted again', reindex: 'Read again', text_edit: 'Text corrected', text_edit_cleared: 'Text of the PDF again' };
export function changeWords(a: NonNullable<MapAnswer['auditLog']>[number], sections: Section[]) {
  const s = a.sectionKey && sections.find((x) => x.sectionKey === a.sectionKey), to = a.action === 'map' ? clean(String(a.after?.aiSubtopicName ?? '')) || 'whole chapter' : a.action === 'subtopic_coverage' ? (a.after?.status ? 'not in this book' : 'may be in this book') : '';
  return { title: DONE[a.action] ?? a.action, note: [s && sectionName(s), to && `now: ${to}`].filter(Boolean).join(', ') };
}
