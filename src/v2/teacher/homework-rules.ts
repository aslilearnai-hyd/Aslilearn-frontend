import { dayKey } from '../lib/dates.ts';
import { normalizeSubjectDisplayKey as key } from '../../lib/subject-names.ts';
import { isActive, type Pupil } from './rules.ts';

export type HandIn = { _id: string; studentId: { _id: string; fullName: string } | null; submissionLink: string; description?: string; submittedAt: string };
export type Homework = {
  _id: string; title: string; description?: string; deadline?: string; fileUrl?: string; subject?: { _id: string; name: string } | null;
  classNumber?: string; topic?: string; createdAt?: string; teacherId?: string;
};
export type Given = { homework: Homework; submissions: HandIn[] };
/** Homework with what came back. `all`: how many students it is for. `mine`: given by this teacher, not by the office or a colleague. */
export type Work = Homework & { mine: boolean; open: boolean; all: number; handed: (HandIn & { pupil: Pupil })[]; missing: Pupil[] };

/** Homework goes to a class number, so to every section. */
export const isFor = (w: Pick<Homework, 'classNumber'>, c: { classNumber?: string } | null | undefined) => !w.classNumber || w.classNumber === c?.classNumber;

export type Taught = { _id: string; name: string; classNumber?: string };
/** Homework without a class: the server then shows it to the class of its subject. Only when the subject has none either, to every class. */
const classOf = (h: Homework, subjects: Taught[]) => {
  const s = subjects.find((x) => x._id === h.subject?._id);
  return h.classNumber || s?.classNumber || /_(\d+)$/.exec(h.subject?.name ?? '')?.[1];
};

/** The server also sends homework of other subjects, but only when one of these students handed it in: half a picture, so it is left out. */
const ofOwn = ({ homework: h, submissions }: Given, me: string, subjects: string[]) =>
  h.teacherId === me || !submissions.length || subjects.some((s) => key(s) === key(h.subject?.name ?? ''));

/** Open homework first, the nearest last day on top; then what is over, the newest first. */
export function given(list: Given[], pupils: Pupil[], me: string, own: string[], subjects: Taught[] = [], now = new Date()): Work[] {
  const today = dayKey(now), last = (w: Homework) => (w.deadline ? dayKey(w.deadline) : '');
  return list.filter((x) => ofOwn(x, me, own)).flatMap(({ homework, submissions }) => {
    const h = { ...homework, classNumber: classOf(homework, subjects) }, mine = h.teacherId === me;
    const theirs = pupils.filter((p) => isFor(h, p.assignedClass));
    if (!mine && !theirs.length) return []; // of a class this teacher does not have
    const newest = [...submissions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    const handed = theirs.flatMap((pupil) => { const last = newest.find((s) => s.studentId?._id === pupil._id); return last ? [{ ...last, pupil }] : []; });
    const missing = theirs.filter((p) => isActive(p) && !handed.some((x) => x.pupil._id === p._id));
    return [{ ...h, mine, open: !h.deadline || last(h) >= today, all: handed.length + missing.length, handed, missing }];
  }).sort((a, b) => Number(b.open) - Number(a.open) || (a.open ? last(a).localeCompare(last(b)) : last(b).localeCompare(last(a))));
}

export const isLate = (h: Pick<HandIn, 'submittedAt'>, w: Pick<Homework, 'deadline'>) => Boolean(w.deadline) && dayKey(h.submittedAt) > dayKey(w.deadline!);

/** What came back, the newest first, with the homework it belongs to. */
export const handIns = (work: Work[]) => work.flatMap((w) => w.handed.map((h) => ({ ...h, work: w }))).sort((a, b) =>
  b.submittedAt.localeCompare(a.submittedAt));

/** `to`: a class number. The file is chosen, or stands somewhere on the web. */
export type Draft = { title: string; description: string; subject: string; to: string; topic: string; date: string; deadline: string; address: string };
export function wrongIn(d: Draft, hasFile: boolean) {
  const wrong: Partial<Record<keyof Draft | 'file', string>> = {};
  if (!d.title.trim()) wrong.title = 'Give it a title.';
  if (!d.subject) wrong.subject = 'Choose the subject.';
  if (!d.to) wrong.to = 'Choose the class.';
  if (!d.deadline) wrong.deadline = 'Choose the last day.';
  else if (d.deadline < d.date) wrong.deadline = 'The last day comes before the first day.';
  if (d.address.trim() && !/^https?:\/\/[^\s/]+\.\S+$/i.test(d.address.trim())) wrong.address = 'Copy the full address. It starts with https://';
  else if (!hasFile && !d.address.trim()) wrong.file = 'Choose a file, or write its web address below.';
  return wrong;
}
/** As the server wants it. */
export const forServer = ({ to, address: _, ...d }: Draft, fileUrl: string) => ({
  ...d, title: d.title.trim(), description: d.description.trim(), topic: d.topic.trim(), fileUrl, classNumber: to,
});
