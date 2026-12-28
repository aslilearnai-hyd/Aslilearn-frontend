import { useQueries } from '@tanstack/react-query';
import { addMonths, format } from 'date-fns';
import { api } from '../data/api';
import { useUser } from '../data/session';
import type { SchoolEvent } from './calendar';

/** School events of this month and the next, and of the month that is on the screen. */
export function useSchoolEvents<E extends SchoolEvent = SchoolEvent>(month: Date) {
  const { role } = useUser(), now = new Date();
  const months = [...new Set([now, addMonths(now, 1), month, addMonths(month, 1)].map((m) => format(m, 'yyyy-MM')))];
  return useQueries({
    queries: months.map((m) => {
      const path = `/api/${role}/calendar/events?month=${m}`;
      return { queryKey: ['v2', path], queryFn: () => api<{ data: E[] }>(path) };
    }),
    combine: (all) => ({
      events: [...new Map(all.flatMap((q) => q.data?.data ?? []).map((e) => [e.id, e])).values()], // an event over two months comes twice
      loading: all.some((q) => q.isPending), failed: all.some((q) => q.isError && !q.data), retry: () => all.forEach((q) => void q.refetch()),
    }),
  });
}
