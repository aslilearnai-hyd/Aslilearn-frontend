import { getUser } from '@/lib/auth-utils';

/**
 * Lists this tab shows again at once after a reload, while the server is asked behind them. They go when the tab closes or
 * the person signs out (client-cache-reset.ts). Only plain lists: never what a person did, such as results or finished
 * lessons, no list whose rows open in a form (an old value would be saved again), and not the exams of a student: their
 * times decide whether an exam opens.
 */
const LISTS = [
  ...['subjects', 'asli-prep-content'].map((x) => `/api/student/${x}`),
  ...['classes', 'students', 'subjects', 'exams'].map((x) => `/api/teacher/${x}`),
  '/api/admin/exams/viewable',
];
const MINUTES = 30, MOST = 400_000;
const KEPT = 'v2-list:';
const place = (path: string) => { const id = (getUser() as { _id?: string } | null)?._id; return id && LISTS.includes(path.split('?')[0]) ? `${KEPT}${id}:${path}` : ''; };

export function kept<T>(path: string): T | undefined {
  const at = place(path);
  if (!at) return undefined;
  try {
    const { time, data } = JSON.parse(sessionStorage.getItem(at) ?? '{}') as { time?: number; data?: T };
    return time && Date.now() - time < MINUTES * 60_000 ? data : undefined;
  } catch { return undefined; }
}

export function keep(path: string, data: unknown) {
  const at = place(path);
  if (!at) return;
  const text = JSON.stringify({ time: Date.now(), data });
  try {
    // a server of before December 2026 sends whole exam papers in its lists: those never stay on the device
    if (text.length > MOST || text.includes('"questionText"')) sessionStorage.removeItem(at);
    else sessionStorage.setItem(at, text);
  } catch { /* full or blocked: the page waits for the server, as before */ }
}
