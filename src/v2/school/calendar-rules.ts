import type { CalendarEvent } from '../kit/EventCalendar';
import { dayKey } from '../lib/dates.ts';
import { examDays, liveDays, schoolDays } from '../shared/calendar.ts';
import type { Live } from '../shared/live.ts';

export type SchoolEvent = { _id: string; name: string; date: string; endDate?: string; description?: string };
export type EventForm = { name: string; date: string; description: string };
type ListedExam = { _id: string; title: string; startDate: string; endDate: string; classNumber?: string };

export const isPast = (day: string, now = new Date()) => dayKey(day) < dayKey(now);
/** The own events, every exam the school can see and the live classes. An end before the day is left out: the server moves only the day of an event. */
export function eventsOf({ own, exams, live }: { own: SchoolEvent[]; exams: ListedExam[]; live: Live[] }, now = new Date()): CalendarEvent[] {
  return [
    ...exams.flatMap((e) => examDays({
      id: e._id, title: e.title, startDate: e.startDate, endDate: e.endDate, path: `/admin/exams/${e._id}`,
      about: e.classNumber && `Class ${e.classNumber}`, tone: new Date(e.startDate) <= now && new Date(e.endDate) >= now ? 'warn' : 'info',
    })),
    ...liveDays(live, '/admin/live'),
    ...schoolDays(own.map((e) => ({ id: e._id, title: e.name, startDate: e.date, description: e.description,
      endDate: e.endDate && dayKey(e.endDate) > dayKey(e.date) ? e.endDate : undefined }))),
  ];
}
/** No event is put into the past; one that is over cannot be opened. */
export const mistakes = (f: EventForm, today = dayKey(new Date())) => ({
  name: f.name.trim() ? '' : 'Write the name of the event.', date: !f.date ? 'Choose the day.' : f.date < today ? 'This day is over.' : '',
});
/** All of it every time: what is left out, the server empties. */
export const bodyOf = (f: EventForm) => ({ name: f.name.trim(), date: f.date, description: f.description.trim() });
