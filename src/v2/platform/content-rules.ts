import { extractClassNumberFromSubjectName, extractPlainSubjectName } from '../../lib/subject-names.ts';

export type SubjectRow = { _id: string; name: string; board: string; stateName?: string; classNumber?: string; productCategory?: string; description?: string; isActive?: boolean };
export type Item = { _id: string; title: string; description?: string; type: string; board?: string; stateName?: string; productCategory?: string; classNumber?: string; chapter?: string; module?: string; topic?: string; date?: string; fileUrl?: string; fileUrls?: string[]; thumbnailUrl?: string; duration?: number; createdAt?: string; isActive?: boolean; subject: { _id: string; name: string; classNumber?: string; missingFromCatalog?: boolean } };

export const plain = extractPlainSubjectName;
const number = (v?: string | null) => String(v ?? '').match(/\d+/)?.[0] ?? '';
export const classOf = (s: Pick<SubjectRow, 'name' | 'classNumber'>) => number(s.classNumber) || number(extractClassNumberFromSubjectName(s.name));
export type Place = { board: string; product: string; cls: string };
export const subjectsAt = (all: SubjectRow[], at: Place) => all.filter((s) => s.board === at.board && (s.productCategory ?? '') === at.product && classOf(s) === at.cls).sort((a, b) => plain(a.name).localeCompare(plain(b.name)));
/** Its subject was deleted: no student can find it any more. */
export const isLost = (c: Item) => Boolean(c.subject?.missingFromCatalog);

export const KINDS = ['TextBook', 'Workbook', 'Material', 'Video', 'Audio'] as const;
export type ItemForm = { type: string; title: string; description: string; chapter: string; module: string; date: string; link: string };
export const itemForm = (c?: Item): ItemForm => ({ type: c?.type ?? 'TextBook', title: c?.title ?? '', description: c?.description ?? '', chapter: number(c?.chapter), module: number(c?.module), date: c?.date?.slice(0, 10) ?? '', link: /^https?:/.test(c?.fileUrl ?? '') ? c!.fileUrl! : '' });
export const byLink = (type: string) => type === 'Video' || type === 'Audio';
const isLink = (t: string) => { try { return /^https?:$/.test(new URL(t.trim()).protocol); } catch { return false; } };

/** A stored file stays when the form is saved. One with an address on the internet does not count: it stands in the box, and an emptied box takes it away. */
export const keepsFile = (c?: Item) => Boolean(c?.fileUrl) && !itemForm(c).link;
/** `hasFile`: chosen now, or kept from before. */
export function itemMistakes(f: ItemForm, hasFile: boolean): Partial<Record<keyof ItemForm, string>> {
  const all: Partial<Record<keyof ItemForm, string>> = {
    title: f.title.trim() ? '' : 'Write the title.', chapter: f.type === 'Video' && !+f.chapter ? 'A video needs the number of its chapter.' : '',
    link: f.link.trim() ? (isLink(f.link) ? '' : 'Copy the whole address, with https://') : hasFile ? '' : byLink(f.type) ? 'Write the address, or choose a file.' : 'Choose a file.',
  };
  return Object.fromEntries(Object.entries(all).filter(([, t]) => t));
}

/** What changed, for the server. Nothing changed: empty. Every save makes the server read a linked book again, and that can cost money. */
export function changes(before: ItemForm, now: ItemForm) {
  const same = (k: keyof ItemForm) => before[k].trim() === now[k].trim(), body: Record<string, string> = {};
  for (const k of ['title', 'description', 'date'] as const) if (!same(k)) body[k] = now[k].trim();
  if (!same('chapter')) body.chapter = now.chapter;
  if (now.type === 'Video' && !same('module')) body.module = now.module;
  return body;
}
