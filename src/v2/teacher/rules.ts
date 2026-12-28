import { dayKey } from '../lib/dates.ts';
import { shortName } from '../shared/people.ts';
import { isBreak, type Lesson } from '../shared/timetable.ts';

export type ClassRow = {
  _id: string; classNumber: string; section?: string; subjects: { id: string; name: string }[]; assignmentSubjectIds?: string[];
  schedule: string; room: string;
};
export type Pupil = {
  _id: string; fullName: string; email: string; phone?: string; isActive?: boolean; deletedAt?: string | null; lastLogin?: string | null;
  assignedClass?: { _id: string; classNumber: string; section?: string } | null;
};

export { inOrder, isActive, isQuiet, longName, present, shortName } from '../shared/people.ts';

/** Without a room in the timetable the server answers "Room 8A" for class 8A, or a dash. */
export const roomOf = (c: ClassRow) => (c.room === `Room ${shortName(c)}` || c.room === '—' ? '' : c.room);
export const scheduleOf = (c: ClassRow) => (c.schedule === 'Not scheduled' ? '' : c.schedule);

/** What this teacher teaches in a class. `mine`: ids of the subjects of the teacher. */
export function taught(c: ClassRow, mine: string[]): string[] {
  const named = (ids: string[]) => c.subjects.filter((s) => ids.includes(s.id));
  const given = named(c.assignmentSubjectIds ?? []), own = given.length ? given : named(mine);
  return (own.length ? own : c.subjects).map((s) => s.name);
}

/** The lesson that runs now, or the next one of today. */
export function lessonNow(lessons: Lesson[], now = new Date()): Lesson | undefined {
  const minutes = (time: string) => { const [h, m] = time.split(':'); return +h * 60 + +m; };
  const clock = now.getHours() * 60 + now.getMinutes();
  return lessons
    .filter((l) => dayKey(l.date) === dayKey(now) && !isBreak(l) && l.status !== 'Cancelled' && minutes(l.endTime) > clock)
    .sort((a, b) => minutes(a.startTime) - minutes(b.startTime))[0];
}

const MOVED: Record<string, string> = {
  classes: '/teacher/classes', students: '/teacher/students', calendar: '/teacher/calendar', timetable: '/teacher/timetable', settings: '/teacher/settings',
  reports: '/teacher/reports', 'vidya-ai': '/teacher/tools', 'edu-ott': '/edu-ott', eduott: '/edu-ott', 'learning-paths': '/learning-paths',
};
/** The old app kept every page behind one address: /teacher/dashboard?tab=classes. */
export const newAddress = (search: string) => MOVED[new URLSearchParams(search).get('tab') ?? ''] ?? '';
