import { extractClassNumberFromSubjectName, subjectDisplayLabel } from '../../lib/subject-names.ts';
import { byText, isActive } from '../shared/people.ts';
import type { ClassRow, SubjectOf, Teacher } from './rules';

/** One subject as people know it. A class or a teacher can hold any of its copies (`variantIds`), such as Maths and Maths_9.
  `classOf`: the class of a copy that is made for one class only. */
export type Subject = { _id: string; title: string; variantIds: string[]; classOf?: Record<string, string>; teachers: { id: string; fullName: string }[] };
/** A subject as the server sends it. In the list of the school `variantIds` puts History and Geography into one line;
  `?includeCatalog=true` gives each alone. */
export type Sent = SubjectOf & { productCategory?: string; variantIds?: string[]; teachers?: { id: string; fullName: string }[] };
export type Pair = { classId: string; subjectId: string };

const titleOf = (s: Sent) => {
  const name = subjectDisplayLabel(s.name), track = (s.productCategory ?? '').replace(/^IIT_/i, '').toLowerCase();
  return !track || /general|none|all/.test(track) || name.toLowerCase().includes(track) ? name : `${name} IIT ${track[0].toUpperCase()}${track.slice(1)}`;
};
/** `listed`: what the school may choose from. `each`: every subject alone, with its own name. Copies are those with one title,
  also when the list leaves them out. */
export function bySubject(listed: Sent[], each: Sent[]): Subject[] {
  const alone = new Map(each.map((s) => [s._id, s])), of = new Map<string, Subject>();
  const add = (s: Sent, only?: boolean) => {
    const title = titleOf(s), key = title.toLowerCase(), old = of.get(key);
    if (!old && only) return;
    const ofClass = extractClassNumberFromSubjectName(s.name);
    of.set(key, { _id: old?._id ?? s._id, title, variantIds: [...new Set([...(old?.variantIds ?? []), s._id])],
      classOf: { ...old?.classOf, ...(ofClass && { [s._id]: ofClass }) },
      teachers: [...new Map([...(old?.teachers ?? []), ...(s.teachers ?? [])].map((t) => [t.id, t])).values()] });
  };
  // the main copy of a line comes first: that one is given to a class that has none yet
  listed.forEach((s) => add(alone.get(s._id) ?? s));
  listed.flatMap((s) => s.variantIds ?? []).forEach((id) => { const s = alone.get(id); if (s) add(s); });
  each.forEach((s) => add(s, true));
  return [...of.values()].sort((a, b) => byText(a.title, b.title));
}
/** Its name on every screen. */
export const nameIn = (held: SubjectOf, subjects: Subject[]) => subjects.find((s) => s.variantIds.includes(held._id))?.title ?? subjectDisplayLabel(held.name);
/** What a class holds, each subject once and with its name; also what the list of the school does not know. */
export const shownOf = (held: SubjectOf[], subjects: Subject[]) =>
  [...new Map(held.map((s) => { const title = nameIn(s, subjects); return [title, { _id: s._id, title }]; })).values()];
/** The names of what a class or a teacher holds, each once. */
export const namesOf = (held: SubjectOf[], subjects: Subject[]) => shownOf(held, subjects).map((s) => s.title);

const copies = (s: Subject) => new Set(s.variantIds);
/** The subjects of the list that are held, whichever copy it is. */
export const heldOf = (held: string[], subjects: Subject[]) => subjects.filter((s) => { const all = copies(s); return held.some((id) => all.has(id));
  }).map((s) => s._id);
/** Held, but not in the list of the school: they stay when something else is changed. */
export const foreignOf = (held: string[], subjects: Subject[]) => held.filter((id) => !subjects.some((s) => copies(s).has(id)));

/** The copy for a class that has none yet: its own, when the main one is made for another class. */
const copyFor = (s: Subject, classNumber = '') => s.classOf?.[s._id] ? s.variantIds.find((id) => s.classOf![id] === classNumber) ?? s._id : s._id;

/** What is saved for the subjects `on`: the copy that is held already, and everything the list does not know. */
export const keepCopies = (held: string[], subjects: Subject[], on: string[], classNumber?: string) => [
  ...subjects.filter((s) => on.includes(s._id)).flatMap((s) => { const all = copies(s), own = held.filter((id) => all.has(id));
    return own.length ? own : [copyFor(s, classNumber)]; }),
  ...foreignOf(held, subjects)];

/** The class itself has the subject. */
export const holds = (cls: ClassRow, s: Subject) => { const all = copies(s); return cls.assignedSubjects.some((x) => all.has(x._id)); };

/** Subject of the list -> its classes, as the teacher has them now. */
export const plan = (t: Pick<Teacher, 'subjects' | 'assignments'>, subjects: Subject[]): Record<string, string[]> =>
  Object.fromEntries(heldOf([...t.subjects.map((s) => s._id), ...t.assignments.map((a) => a.subjectId)], subjects).map((id) => {
    const all = copies(subjects.find((s) => s._id === id)!);
    return [id, [...new Set(t.assignments.filter((a) => all.has(a.subjectId)).map((a) => a.classId))]];
  }));

/** Classes of an old record that are not tied to a subject. They are lost when the plan is saved,
  so they are shown. It can also hold a number in place of an id. */
export const looseClasses = (t: Pick<Teacher, 'assignedClassIds' | 'assignments'>, classes: ClassRow[]) =>
  classes.filter((c) => (t.assignedClassIds.includes(c.id) || t.assignedClassIds.includes(c.classNumber)) && !t.assignments.some((a) => a.classId === c.id));

/** The one call that saves subjects and classes together. In a class the teacher gets the copy that class has. */
export function planBody(t: Pick<Teacher, 'subjects' | 'assignments'>, to: Record<string, string[]>, subjects: Subject[],
  classes: ClassRow[]): { subjectIds: string[]; assignments: Pair[] } {
  const on = Object.keys(to), held = t.subjects.map((s) => s._id);
  const pairs = subjects.filter((s) => on.includes(s._id)).flatMap((s) => to[s._id].flatMap((classId): Pair[] => {
    const all = copies(s), had = t.assignments.find((a) => a.classId === classId && all.has(a.subjectId)), row = classes.find((c) => c.id === classId);
    return row ? [{ classId, subjectId: had?.subjectId ?? row.assignedSubjects.find((x) => all.has(x._id))?._id ?? copyFor(s, row.classNumber) }] : [];
  }));
  const other = t.assignments.filter((a) => foreignOf([a.subjectId], subjects).length && classes.some((c) => c.id === a.classId));
  const assignments = [...pairs, ...other];
  // of a subject with classes the teacher keeps no copy that is made for another class
  const stays = keepCopies(held, subjects, on).filter((id) => { const s = subjects.find((x) => copies(x).has(id)), of = s?.classOf?.[id];
    return !s || !of || !to[s._id].length || to[s._id].some((classId) => classes.find((c) => c.id === classId)?.classNumber === of); });
  return { subjectIds: [...new Set([...stays, ...assignments.map((a) => a.subjectId)])], assignments };
}

/** Who teaches a subject in a class. */
export const teachersIn = (cls: ClassRow, subjectId: string, subjects: Subject[], teachers: Teacher[]) => {
  const s = subjects.find((x) => copies(x).has(subjectId)), all = s ? copies(s) : new Set([subjectId]);
  return teachers.filter((t) => t.assignments.some((a) => a.classId === cls.id && all.has(a.subjectId)));
};
/** Subjects of a class that nobody teaches who can sign in. */
export const untaught = (cls: ClassRow, subjects: Subject[], teachers: Teacher[]) =>
  cls.assignedSubjects.filter((s) => !teachersIn(cls, s._id, subjects, teachers).some(isActive));
/** In the class, but for no subject. */
export const teachersBeside = (cls: ClassRow, teachers: Teacher[]) => teachers.filter((t) => looseClasses(t, [cls]).length > 0);
/** Everybody who still points at the class, switched off or not. */
export const teachersOf = (cls: ClassRow, teachers: Teacher[]) =>
  teachers.filter((t) => t.assignments.some((a) => a.classId === cls.id) || looseClasses(t, [cls]).length > 0);
/** Old records that name a class by its number: when the number of a class changes, they get another class. */
export const byNumber = (numbers: string[], teachers: Teacher[]) => teachers.filter((t) => numbers.some((n) => t.assignedClassIds.includes(n)));
