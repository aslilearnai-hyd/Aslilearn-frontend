import { format } from 'date-fns';
import type { CalendarEvent } from '../kit/EventCalendar';
import { dayKey, type Tone } from '../lib/dates.ts';
import type { Live } from './live.ts';

export type SchoolEvent = { id: string; title: string; startDate: string; endDate?: string; description?: string };
const time = (d: string) => format(new Date(d), 'h:mm aaa');

/** An exam stands on its first and on its last day, not on every day between. */
export function examDays({ id, startDate, endDate, ...e }: { id: string; title: string; startDate: string; endDate: string; tone: Tone; path?: string; about?: string }): CalendarEvent[] {
  const { about, ...base } = e, note = (t: string) => [about, t].filter(Boolean).join(', ');
  const first = { ...base, id: `${id}-first`, day: startDate, kind: 'Exam', note: note(`opens ${time(startDate)}`) };
  return dayKey(startDate) === dayKey(endDate) ? [first] : [first, { ...base, id: `${id}-last`, day: endDate, kind: 'Exam, last day', note: note(`until ${time(endDate)}`) }];
}
export const liveDays = (live: Live[], page: string): CalendarEvent[] => live.filter((l) => l.scheduledStartTime).map((l) => ({
  id: l._id, title: l.title, day: l.scheduledStartTime!, tone: l.status === 'live' ? 'warn' : 'info', kind: 'Live class', note: l.status === 'live' ? 'on now' : time(l.scheduledStartTime!), path: `${page}?id=${l._id}`,
}));
export const schoolDays = (list: SchoolEvent[]): CalendarEvent[] => list.map((s) => ({ id: s.id, title: s.title, day: s.startDate, lastDay: s.endDate, tone: 'ok', kind: 'School event', note: s.description }));
