import type { ThingName } from '../kit/Thing';
import { plural } from '../lib/text.ts';
import { isActive } from '../shared/people.ts';
import { untaught, type Subject } from './subject-rules.ts';

/** `assignedClass`: an id. It can still point at a class that was deleted. */
export type Pupil = {
  _id: string; fullName: string; email: string; phone?: string; classNumber?: string; assignedClass?: string | null;
  assignedSubjects?: string[]; isActive?: boolean; deletedAt?: string | null; lastLogin?: string | null; createdAt?: string;
};
export type SubjectOf = { _id: string; name: string };
export type ClassRow = { id: string; classNumber: string; section?: string; assignedSubjects: SubjectOf[]; teachers: { id: string; name: string }[] };
export type Teacher = {
  _id: string; fullName: string; email: string; phone?: string; department?: string; qualifications?: string; isActive?: boolean;
  subjects: SubjectOf[]; assignedClassIds: string[]; assignments: { classId: string; subjectId: string }[];
};
export type Seats = { totalStudents: number; totalTeachers: number; licensedStudents: number; licensedTeachers: number };

/** After class 12 a class is only kept for its students. */
export const isFinished = (c: Pick<ClassRow, 'classNumber'>) => /^finished/i.test(c.classNumber);

/** The students of each class. The number the server gives counts removed students too. `none`: without a class, or in one that is gone. */
export function byClass(pupils: Pupil[], classes: Pick<ClassRow, 'id'>[]) {
  const of = new Map<string, Pupil[]>(classes.map((c) => [c.id, []])), none: Pupil[] = [];
  for (const p of pupils) (of.get(p.assignedClass ?? '') ?? none).push(p);
  return { of, none };
}

export type Need = { title: string; note: string; href: string; picture: ThingName };
const some = (names: string[]) => `${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}`;
const TIGHT = 0.95;

/** Can sign in, but has no class. */
export const withoutClass = (teachers: Teacher[], classes: ClassRow[]) => {
  const busy = new Set(classes.flatMap((c) => c.teachers.map((t) => t.id)));
  return teachers.filter((t) => isActive(t) && !busy.has(t._id));
};
/** What the office should look at, from the real lists. */
export function needs(d: { pupils: Pupil[]; classes: ClassRow[]; teachers: Teacher[]; subjects: Subject[]; seats?: Seats },
  nameOf: (c: ClassRow) => string): Need[] {
  const { none } = byClass(d.pupils, d.classes), running = d.classes.filter((c) => !isFinished(c));
  const bare = running.filter((c) => !c.assignedSubjects.length), alone = running.filter((c) => untaught(c, d.subjects, d.teachers).length);
  const free = withoutClass(d.teachers, d.classes);
  const seat = (who: string, used: number, all: number, href: string): Need | false => all > 0 && used >= all * TIGHT && {
    title: used >= all ? `No seat left for ${who}s` : `Only ${plural(all - used, `${who} seat`)} left`,
      note: `${used} of ${all} used. AsliLearn can add more.`, href, picture: 'clock' };
  const all: (Need | false | undefined)[] = [
    none.length > 0 && { title: `${plural(none.length, 'student')} without a class`, note: some(none.map((p) => p.fullName)),
      href: '/admin/students?class=none', picture: 'people' },
    bare.length > 0 && { title: `${plural(bare.length, 'class', 'classes')} without subjects`, note: some(bare.map(nameOf)), href: '/admin/classes?show=bare',
      picture: 'books' },
    alone.length > 0 && { title: `${plural(alone.length, 'class', 'classes')} with a subject that nobody teaches`, note: some(alone.map(nameOf)),
      href: '/admin/classes?show=untaught',
      picture: 'home' },
    free.length > 0 && { title: `${plural(free.length, 'teacher')} without a class`, note: some(free.map((t) => t.fullName)), href: '/admin/teachers?show=free',
      picture: 'people' },
    d.seats && seat('student', d.seats.totalStudents, d.seats.licensedStudents, '/admin/students'),
    d.seats && seat('teacher', d.seats.totalTeachers, d.seats.licensedTeachers, '/admin/teachers'),
  ];
  return all.filter((x): x is Need => Boolean(x));
}

export type Risk = { _id: string; studentId: { _id: string; fullName: string; classNumber?: string } | null; riskScore: number | null };
/** The newest report of each student. The list holds reports, so one student can be in it twice. */
export const latestRisks = (rows: Risk[], here: Pupil[]) => {
  const ids = new Set(here.map((p) => p._id)), seen = new Set<string>();
  return rows.filter((r) => { const id = r.studentId?._id; if (!id || !ids.has(id) || seen.has(id)) return false; seen.add(id); return true; });
};
/** The server sends no date; its ids begin with the second in which they were made. */
export const madeAt = (id: string) => new Date(parseInt(id.slice(0, 8), 16) * 1000);

const MOVED: Record<string, string> = {
  students: '/admin/students', classes: '/admin/classes', teachers: '/admin/teachers', subjects: '/admin/subjects', exams: '/admin/exams',
    results: '/admin/results',
  'learning-paths': '/learning-paths', eduott: '/edu-ott', calendar: '/admin/calendar', timetable: '/admin/timetable', 'vidya-ai': '/ai-tutor',
    settings: '/admin/settings',
};
/** The old app kept every page behind one address: /admin/dashboard?tab=classes. */
export const newAddress = (search: string) => MOVED[new URLSearchParams(search).get('tab') ?? ''] ?? '';
