import { addDays, format, parseISO, startOfWeek } from 'date-fns';

// Weeks only: when the server is asked for days of one's own it counts a whole week instead (OPEN_PROBLEMS, section G).
const DAY = 'yyyy-MM-dd', isDay = (t: string | null): t is string => Boolean(t && /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(parseISO(t).getTime()));
/** The Monday of the week in the address; without one this week. */
export const weekOf = (q: URLSearchParams, now = new Date()) => { const day = q.get('week'); return format(startOfWeek(isDay(day) ? parseISO(day) : now, { weekStartsOn: 1 }), DAY); };
export const moveWeek = (week: string, by: number) => format(addDays(parseISO(week), by * 7), DAY);
