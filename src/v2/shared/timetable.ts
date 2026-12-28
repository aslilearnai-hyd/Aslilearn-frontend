import { addDays, startOfWeek } from 'date-fns';
import { isBreakEntry } from '../../lib/student-timetable-utils.ts';
import type { TimetableEntry } from '../../types/timetable.ts';
import { dayKey } from '../lib/dates.ts';

export type Lesson = {
  _id: string; date: string; startTime: string; endTime: string; room?: string; building?: string; notes?: string;
  subjectId?: { name?: string } | null; teacherId?: { fullName?: string } | null; classId?: { _id: string; classNumber?: string; section?: string } | null; status?: string;
  sessionType: 'Lecture' | 'Lab' | 'Exam' | 'Workshop' | 'Activity' | 'Holiday' | 'Special Class';
};

/** Monday of the school week to show. On a Sunday this week is over, so it is the next one. */
export const schoolWeek = (now = new Date()) => startOfWeek(addDays(now, 1), { weekStartsOn: 1 });

/** Monday to Saturday, and Sunday only when there is a lesson. One line per time of day; `lessons` has one place per day. */
export function weekTable(lessons: Lesson[], monday: Date) {
  const days = Array.from({ length: 7 }, (_, i) => dayKey(addDays(monday, i))).filter((d, i) => i < 6 || lessons.some((l) => dayKey(l.date) === d));
  const times = [...new Set(lessons.map((l) => `${l.startTime}-${l.endTime}`))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  return { days, times: times.map((key) => ({ key, from: key.split('-')[0], to: key.split('-')[1], lessons: days.map((d) => lessons.filter((l) => dayKey(l.date) === d && `${l.startTime}-${l.endTime}` === key)) })) };
}

/** Schools put lunch and breaks in the timetable as a lesson with a teacher and a room. */
export const isBreak = (l: Lesson) => isBreakEntry(l as TimetableEntry);
export const count = (lessons: Lesson[]) => lessons.filter((l) => !isBreak(l)).length;

/** '13:05' -> '1:05 pm'. The school types it: what is not a time stays as it is. */
export function clock(time: string) {
  const [, hour, minute] = /^(\d{1,2}):([0-5]\d)$/.exec(time) ?? [];
  return hour === undefined || +hour > 23 ? time : `${+hour % 12 || 12}:${minute} ${+hour < 12 ? 'am' : 'pm'}`;
}
