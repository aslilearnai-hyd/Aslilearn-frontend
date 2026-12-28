import { useMemo } from 'react';
import { useApi, useData } from '../data/api';
import { inOrder, present } from '../shared/people';
import { bySubject, type Sent } from './subject-rules';
import type { ClassRow, Pupil, Seats, Teacher } from './rules';

export const USERS = '/api/admin/users', CLASSES = '/api/admin/classes', TEACHERS = '/api/admin/teachers', STATS = '/api/admin/dashboard/stats';

// These three lists come bare, all other answers in { data }.
/** All students the school has now. (`/students` would stop at the newest 1,000.) */
export function usePupils() {
  const q = useApi<Pupil[]>(USERS);
  return { /** Removed ones too. */ all: q.data, pupils: useMemo(() => q.data && present(q.data), [q.data]), failed: q.isError && !q.data,
    retry: () => void q.refetch() };
}
export function useClasses() {
  const q = useApi<ClassRow[]>(CLASSES);
  return { classes: useMemo(() => q.data && inOrder(q.data), [q.data]), failed: q.isError && !q.data, retry: () => void q.refetch() };
}
export function useTeachers() {
  const q = useApi<Teacher[]>(TEACHERS);
  return { teachers: useMemo(() => q.data && present(q.data), [q.data]), failed: q.isError && !q.data, retry: () => void q.refetch() };
}
export type Stats = Seats & { activeUsers: number; totalClasses: number };
export const useStats = () => useData<Stats>(STATS);
export const SUBJECTS = '/api/admin/subjects';
export function useSubjects() {
  const a = useData<Sent[]>(SUBJECTS), b = useData<Sent[]>(`${SUBJECTS}?includeCatalog=true`);
  return { subjects: useMemo(() => a.data && b.data && bySubject(a.data, b.data), [a.data, b.data]), failed: (a.isError && !a.data) || (b.isError && !b.data),
    retry: () => { void a.refetch(); void b.refetch(); } };
}
