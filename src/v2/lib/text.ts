export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;

/** A school stores '8', the sign-up page 'Class 8': both read "Class 8". */
export const classWords = (number: string) => `Class ${number.replace(/^\s*class\s*/i, '')}`;

/** Some backend sentences say "1 day(s)". */
export const tidy = (text: string) => text.replace(/([\d,.]+) ([^\d(]*?)(\w+)\((e?s)\)/g, (_, n, between, word, end) => `${n} ${between}${word}${n === '1' ? '' : end}`);

type Sortable = string | number | null | undefined;
export type SortDir = 'up' | 'down';

/** New sorted list. Empty values go last in both directions. */
export function sortBy<T>(rows: T[], get: (row: T) => Sortable, dir: SortDir): T[] {
  const empty = (v: Sortable) => v === null || v === undefined || v === '';
  return [...rows].sort((a, b) => {
    const x = get(a), y = get(b);
    if (empty(x) || empty(y)) return Number(empty(x)) - Number(empty(y));
    const order = typeof x === 'number' && typeof y === 'number'
      ? x - y
      : String(x).localeCompare(String(y), 'en', { numeric: true, sensitivity: 'base' });
    return dir === 'up' ? order : -order;
  });
}

/** 45 min, 1 hr 30 min, 2 hrs: the same words as the weekly report. */
export function studyTime(minutes: number): string {
  const all = Math.round(minutes), hours = Math.floor(all / 60), rest = all % 60;
  return [hours && `${hours} hr${hours > 1 ? 's' : ''}`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ');
}

/** Lines of a table for Excel. A cell that starts like a formula stays text. */
export const csv = (rows: unknown[][]) => rows.map((r) => r.map((c) => { const t = String(c ?? '').replace(/"/g, '""'); return `"${/^[=+@\t\r]|^-(?![\d.,]+%?$)/.test(t) ? "'" : ''}${t}"`; }).join(',')).join('\n');

/** 45 s, 2 min 5 s, 1 h 20 min */
export function spent(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
  return `${Math.floor(s / 3600)} h${Math.floor(s / 60) % 60 ? ` ${Math.floor(s / 60) % 60} min` : ''}`;
}

/** What was typed into a search box, as single words in small letters. */
export const typedWords = (typed: string) => typed.toLowerCase().split(/\s+/).filter(Boolean);
