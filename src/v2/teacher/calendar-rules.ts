import type { CalendarEvent } from '../kit/EventCalendar';
import { dueLabel } from '../lib/dates.ts';
import { examDays, liveDays, schoolDays, type SchoolEvent } from '../shared/calendar.ts';
import type { Live } from '../shared/live.ts';
import type { Work } from './homework-rules';

/** The server sends the exams of the whole school among its events. */
export type FromServer = SchoolEvent & { eventType: 'exam' | 'admin_event'; classNumber?: string };

/** `own`: the exams of the own classes. Only those have a page to open. */
export function eventsOf({ school, live, work, own }: { school: FromServer[]; live: Live[]; work: Work[]; own: { _id: string }[] }, now = new Date()) {
  const exams = school.filter((e) => e.eventType === 'exam').flatMap((e) => {
    const id = e.id.replace(/^exam-/, ''), start = new Date(e.startDate), end = e.endDate ?? e.startDate, open = start <= now && new Date(end) >= now;
    return examDays({
      id, title: e.title, startDate: e.startDate, endDate: end, tone: open ? 'warn' : 'info', about: e.classNumber && `Class ${e.classNumber}`,
      path: own.some((x) => x._id === id) ? `/teacher/exams/${id}` : undefined,
    });
  });
  const homework: CalendarEvent[] = work.filter((w) => w.mine && w.deadline).map((w) => ({
    id: w._id, title: w.title, day: w.deadline!, tone: w.open ? dueLabel(w.deadline!, now).tone : 'info', kind: 'Homework, last day',
    note: [w.subject?.name, w.classNumber && `Class ${w.classNumber}`].filter(Boolean).join(', '), path: `/teacher/homework?id=${w._id}`,
  }));
  return [...exams, ...homework, ...liveDays(live, '/teacher/live'), ...schoolDays(school.filter((e) => e.eventType !== 'exam'))];
}
