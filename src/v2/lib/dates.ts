import { differenceInCalendarDays, format, parseISO } from 'date-fns';

export type Tone = 'info' | 'ok' | 'warn' | 'bad';

/** Calendar day as yyyy-mm-dd. The backend saves a picked date as UTC midnight, so that form is read as a date, not a moment. */
export function dayKey(value: string | Date): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(T00:00:00(\.000)?Z)?$/.test(value)) return value.slice(0, 10);
  return format(new Date(value), 'yyyy-MM-dd');
}

export function dueLabel(due: string | Date, now = new Date()): { text: string; tone: Tone } {
  const day = parseISO(dayKey(due));
  const left = differenceInCalendarDays(day, now);
  if (left < 0) return { text: `Overdue, ${format(day, 'd MMM')}`, tone: 'bad' };
  if (left === 0) return { text: 'Due today', tone: 'bad' };
  if (left === 1) return { text: 'Due tomorrow', tone: 'warn' };
  return { text: `Due ${format(day, 'EEE, d MMM')}`, tone: 'info' };
}

/** 27 Dec 2026. Without a day: `none`. */
export const dayWords = (day: string | Date | null | undefined, none = '') => (day ? format(new Date(day), 'd MMM yyyy') : none);
