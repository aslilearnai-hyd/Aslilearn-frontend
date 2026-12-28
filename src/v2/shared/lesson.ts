import { normalizeSubjectDisplayKey, subjectDisplayLabel } from '../../lib/subject-names.ts';
import { chapterNumberFromContent, compareContentsChapterWise, getVideoDisplayTitle } from '../../lib/video-chapter-schedule.ts';
import type { ThingName } from '../kit/Thing';
import { typedWords } from '../lib/text.ts';

/** A lesson, a book or homework as the server keeps it. */
export type Content = {
  _id: string; title: string; description?: string; type: string; subject?: { _id: string; name: string; board?: string; productCategory?: string | null } | null;
  chapter?: string; module?: string; topic?: string; classNumber?: string; productCategory?: string; board?: string; date?: string; deadline?: string; fileUrl?: string; fileUrls?: string[];
  duration?: number; size?: number; createdAt?: string;
};

export type Kind = 'youtube' | 'drive' | 'video' | 'audio' | 'image' | 'book' | 'file' | 'none';
const ENDS: [Kind, RegExp][] = [
  ['book', /\.pdf$/], ['image', /\.(jpe?g|png|gif|webp|bmp)$/], ['audio', /\.(mp3|wav|m4a|aac|flac)$/], ['video', /\.(mp4|webm|mov|m3u8|mkv|avi)$/], ['file', /\.(docx?|pptx?|xlsx?|txt|zip)$/],
];
const OF_TYPE: Record<string, Kind> = { TextBook: 'book', Workbook: 'book', Material: 'book', Video: 'video', Audio: 'audio' };
/** The server keeps whatever was typed as an address; one that nobody can read is no address. */
function place(fileUrl?: string | null) { try { return fileUrl?.trim() ? new URL(fileUrl.trim(), 'https://own.invalid') : null; } catch { return null; } }
/** What shows this lesson. The ending is read from the path: a signed address goes on after it. */
export function kindOf({ fileUrl, type }: Pick<Content, 'fileUrl' | 'type'>): Kind {
  const address = place(fileUrl);
  if (!address) return 'none';
  const { hostname, pathname } = address;
  if (/(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/.test(hostname)) return 'youtube';
  if (/(^|\.)(drive|docs)\.google\.com$/.test(hostname)) return 'drive';
  return ENDS.find(([, end]) => end.test(pathname.toLowerCase()))?.[0] ?? OF_TYPE[type] ?? 'file';
}

/** Google shows a file inside another page only at its 'preview' address. */
export const drivePreview = (url: string) => url.trim().replace(/open\?id=([\w-]+).*/, 'file/d/$1/preview').replace(/\/(view|edit|preview)?([?#].*)?$/, '/preview');

/** The types a school can add, in the order they are shown. */
export const TYPES: { type: string; one: string; many: string; picture: ThingName }[] = [
  { type: 'Video', one: 'Video', many: 'Videos', picture: 'screen' }, { type: 'TextBook', one: 'Textbook', many: 'Textbooks', picture: 'learn' },
  { type: 'Workbook', one: 'Workbook', many: 'Workbooks', picture: 'books' }, { type: 'Material', one: 'Study material', many: 'Study material', picture: 'paper' },
  { type: 'Audio', one: 'Audio', many: 'Audio', picture: 'sound' }, { type: 'Homework', one: 'Homework', many: 'Homework', picture: 'notebook' },
];
export const typeLook = (type: string) => TYPES.find((t) => t.type === type) ?? { type, one: type, many: type, picture: 'paper' as const };

export const lessonTitle = (c: Content) => (c.type === 'Video' || c.type === 'Audio' ? getVideoDisplayTitle(c) : c.title?.trim() || c.topic?.trim() || 'Lesson without a name');
/** Minutes. From 600 on the server means seconds. */
const minutes = (n: number | undefined) => (n && n > 0 ? Math.max(1, Math.round(n >= 600 ? n / 60 : n)) : 0);
export function lessonNote(c: Content): string {
  const title = lessonTitle(c).toLowerCase(), min = minutes(c.duration);
  const words = [/^\d+$/.test(c.chapter?.trim() ?? '') ? `Chapter ${c.chapter}` : c.chapter, c.topic].map((w) => w?.trim()).filter((w): w is string => Boolean(w) && !title.includes(w!.toLowerCase()));
  return [...new Set(words), min ? `${min} min` : ''].filter(Boolean).join(', ');
}

const typePlace = (type: string) => { const i = TYPES.findIndex((t) => t.type === type); return i < 0 ? 99 : i; };
const byName = (a?: string | null, b?: string | null) => (a ?? '').trim().localeCompare((b ?? '').trim(), undefined, { numeric: true, sensitivity: 'base' });
/** The one order of lessons: subject, chapter (by its number, else by its name), kind, then module and title. */
export const inOrder = (lessons: Content[]): Content[] => {
  const keyed = lessons.map((c) => ({ c, n: chapterNumberFromContent(c) }));
  return keyed.sort((a, b) => byName(a.c.subject?.name, b.c.subject?.name)
    || (a.n !== null && b.n !== null ? a.n - b.n : Number(a.n === null) - Number(b.n === null) || byName(a.c.chapter, b.c.chapter))
    || typePlace(a.c.type) - typePlace(b.c.type) || compareContentsChapterWise(a.c, b.c)).map(({ c }) => c);
};

export type Group = { title: string; lessons: Content[] };
/** One group per type, then one per IIT track. `track` names the track of a lesson, '' for the lessons of the board. */
export function typeGroups(lessons: Content[], track: (c: Content) => string): Group[] {
  const sorted = inOrder(lessons);
  const by = (key: (c: Content) => string, list: Content[]) => { const m = new Map<string, Content[]>(); for (const c of list) m.set(key(c), [...(m.get(key(c)) ?? []), c]); return m; };
  const board = [...by((c) => c.type, sorted.filter((c) => !track(c)))].sort(([a], [b]) => typePlace(a) - typePlace(b)).map(([type, list]) => ({ title: typeLook(type).many, lessons: list }));
  const iit = [...by(track, sorted.filter(track))].sort(([a], [b]) => a.localeCompare(b)).map(([title, list]) => ({ title, lessons: list }));
  return [...board, ...iit];
}

export const lessonWords = (c: Content) => [lessonTitle(c), c.chapter, c.topic, c.description, c.subject?.name].join(' ').toLowerCase();
export const findLessons = (lessons: Content[], { text = '', type = '', subject = '' }: { text?: string; type?: string; subject?: string }) => {
  const want = typedWords(text), key = normalizeSubjectDisplayKey(subject);
  return lessons.filter((c) => (!type || c.type === type) && (!key || normalizeSubjectDisplayKey(c.subject?.name ?? '') === key) && want.every((w) => lessonWords(c).includes(w)));
};

/** How many pages come before page 1 of the printed book, from [page of the file, number printed on it]. Three must agree. */
export function bookPages(seen: [number, number][]): number | null {
  const votes = new Map<number, number>();
  for (const [page, printed] of seen) if (page >= printed && page - printed < 80) votes.set(page - printed, (votes.get(page - printed) ?? 0) + 1);
  const best = [...votes].sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= 3 ? best[0] : null;
}

/** Files of the teacher, each once. */
export const homeworkFiles = (w: Pick<Content, 'fileUrl' | 'fileUrls'>) => [...new Set([w.fileUrl, ...(w.fileUrls ?? [])])].filter((f): f is string => Boolean(f?.trim()));

/** Lessons as the server sends them, with the subject called as people call it: 'Science_9' is Science. */
export const named = (list: Content[]): Content[] => list.map((c) => (c.subject ? { ...c, subject: { ...c.subject, name: subjectDisplayLabel(c.subject.name) || c.subject.name } } : c));
export const isLesson = (c: Content) => c.type.toLowerCase() !== 'homework';
/** The subject of this list that a name means: 'maths', 'Maths_8' and "Mathematics" are one. */
export const subjectOf = <S extends { name: string }>(name: string, subjects: S[]) => subjects.find((s) => normalizeSubjectDisplayKey(s.name) === normalizeSubjectDisplayKey(name));

/** The library items of each subject. One of a subject that is not in the list goes to the subject with the same name. */
export function bySubject(subjects: { _id: string; name: string }[], contents: Content[]): Map<string, Content[]> {
  const list = new Map(subjects.map((s) => [s._id, [] as Content[]]));
  for (const c of contents) {
    if (!c.subject) continue;
    const own = list.has(c.subject._id) ? c.subject._id : subjectOf(c.subject.name, subjects)?._id;
    if (own) list.get(own)!.push(c);
  }
  return list;
}
export const lessonsBySubject = (subjects: { _id: string; name: string }[], contents: Content[]) => bySubject(subjects, contents.filter(isLesson));
