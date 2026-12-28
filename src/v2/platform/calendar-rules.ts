import { format } from 'date-fns';
import type { CalendarEvent } from '../kit/EventCalendar';
import { dayKey } from '../lib/dates.ts';

export type Entry = { id: string; title: string; startDate: string; endDate: string; type: 'exam' | 'holiday' | 'custom' | 'school_event'; description?: string; meta?: { subject?: string; schoolNames?: string[] } };
export type NewEvent = { title: string; schoolId: string; from: string; to: string; start: string; end: string; eventKind: 'custom' | 'holiday'; description: string };

/** Older events begin with a line "Priority: Medium" that nobody needs. */
const note = (text = '') => text.replace(/^Priority: \w+\s*/, '').trim();
const KIND = { exam: 'Exam', holiday: 'Holiday', custom: 'Event', school_event: 'From the school' } as const, TONE = { exam: 'warn', holiday: 'ok', custom: 'info', school_event: 'info' } as const;
const time = (e: Entry) => { const [a, b] = [e.startDate, e.endDate].map((d) => format(new Date(d), 'HH:mm')); return dayKey(e.startDate) === dayKey(e.endDate) && a !== '00:00' ? `${format(new Date(e.startDate), 'h:mm aaa')}${b > a && b !== '23:59' ? ` to ${format(new Date(e.endDate), 'h:mm aaa')}` : ''}` : ''; };

export const shown = (list: Entry[]): (CalendarEvent & { mine: boolean })[] => list.map((e) => ({
  id: e.id, title: e.title, day: e.startDate, lastDay: e.endDate, kind: KIND[e.type], tone: TONE[e.type], mine: e.type !== 'exam', path: e.type === 'exam' ? `/super-admin/exams/${e.id}` : undefined,
  note: [time(e), e.type === 'exam' ? e.meta?.schoolNames?.join(', ') : note(e.description)].filter(Boolean).join(', '),
}));

/** What is wrong with a new event. `today` as yyyy-mm-dd. */
export function eventMistakes(f: NewEvent, today = dayKey(new Date())): Partial<Record<keyof NewEvent, string>> {
  const all: Partial<Record<keyof NewEvent, string>> = {
    title: f.title.trim() ? '' : 'Write the name of the event.', schoolId: f.schoolId ? '' : 'Choose the school.', from: !f.from ? 'Choose the day.' : f.from < today ? 'This day is over.' : '', to: f.to && f.to < f.from ? 'The last day comes before the first.' : '',
    end: f.end && !f.start ? 'Write also when it starts.' : f.start && f.end && (f.to || f.from) === f.from && f.end <= f.start ? 'It ends before it starts.' : '',
  };
  return Object.fromEntries(Object.entries(all).filter(([, text]) => text));
}
export const eventBody = (f: NewEvent) => ({
  title: f.title.trim(), schoolId: f.schoolId, eventKind: f.eventKind, description: f.description.trim(),
  startDate: new Date(`${f.from}T${f.start || '00:00'}`).toISOString(), endDate: new Date(`${f.to || f.from}T${f.end || (f.start && !f.to ? f.start : '23:59')}`).toISOString(),
});
