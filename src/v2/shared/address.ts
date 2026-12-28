import { useEffect, useState } from 'react';
import { isToday, parseISO } from 'date-fns';
import { useLocation, useSearch } from 'wouter';
import { dayKey } from '../lib/dates';

/** The filters of a list stand in its address, so Back finds the list as it was. */
export function useAddress() {
  const q = new URLSearchParams(useSearch()), [here, go] = useLocation();
  const set = (name: string, value: string) => { if (value) q.set(name, value); else q.delete(name); go(`${here}${q.size ? `?${q}` : ''}`, { replace: true }); };
  return { q, set };
}

/** Words in a search box. They reach the address when the typing rests: a browser takes only so many changes. */
export function useTyped() {
  const [, go] = useLocation(), [typed, setTyped] = useState(() => new URLSearchParams(window.location.search).get('find') ?? '');
  useEffect(() => {
    const wait = setTimeout(() => {
      const q = new URLSearchParams(window.location.search);
      if ((q.get('find') ?? '') === typed) return;
      if (typed) q.set('find', typed); else q.delete('find');
      go(`${window.location.pathname}${q.size ? `?${q}` : ''}`, { replace: true, state: window.history.state });
    }, 300);
    return () => clearTimeout(wait);
  }, [typed, go]);
  return [typed, setTyped] as const;
}

/** The chosen day of a calendar. Today needs no address. */
export function useDay() {
  const { q, set } = useAddress(), asked = q.get('day') ?? '', there = /^\d{4}-\d{2}-\d{2}$/.test(asked) ? parseISO(asked) : new Date(NaN);
  return [Number.isNaN(there.getTime()) ? new Date() : there, (d: Date) => set('day', isToday(d) ? '' : dayKey(d))] as const;
}
