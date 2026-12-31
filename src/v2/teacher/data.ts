import { useMemo } from 'react';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { api, useApi, useData } from '../data/api';
import { useUser } from '../data/session';
import type { Lesson } from '../shared/timetable';
import { given, type Given } from './homework-rules';
import type { Doing, forTips, Remark } from './progress-rules';
import { inOrder, isActive, present, type ClassRow, type Pupil } from './rules';

export const HOMEWORK = '/api/teacher/homework', HAND_INS = '/api/teacher/homework-submissions', DIARY = '/api/teacher/work-diary';

/** The own classes and the students in them. A teacher without a school has none, so nothing is asked. */
export function useClasses() {
  const on = { enabled: !useUser().isIndividualAccount };
  const list = useData<ClassRow[]>('/api/teacher/classes', on), rows = useData<Pupil[]>('/api/teacher/students?lite=1', on);
  return {
    classes: useMemo(() => list.data && inOrder(list.data), [list.data]),
    pupils: useMemo(() => rows.data && present(rows.data), [rows.data]),
    failed: list.isError && !list.data, noPupils: rows.isError && !rows.data,
    retry: () => { void list.refetch(); void rows.refetch(); },
  };
}

export type Subject = { _id: string; name: string; classNumber?: string; board?: string; productCategory?: string };
type Me = {
  id: string; fullName: string; email: string; phone: string; department: string; qualifications: string; schoolName: string;
  subjects: { _id: string; name: string }[];
};
export const ME = '/api/teacher/me';
export const useMe = () => useData<Me>(ME);

/** What the teacher may teach with: the own subjects and those of the classes. */
export const useSubjects = () => useData<Subject[]>('/api/teacher/subjects');

type Full = Subject & { classNumber?: string };
/** The subjects of the teacher and of the classes, each with its board and class. */
export const useTaught = () => useApi<{ data: { teacherSubjects: Full[] } }, Full[]>('/api/teacher/dashboard?lite=1',
  { select: (r) => r.data.teacherSubjects });

/** The server takes homework only for the own subjects. Their board and class come with the longer list. */
export function useOwnSubjects() {
  const me = useMe(), all = useTaught();
  return {
    subjects: me.data && all.data?.filter((s) => me.data.subjects.some((x) => x._id === s._id)),
    failed: (me.isError && !me.data) || (all.isError && !all.data), retry: () => { void me.refetch(); void all.refetch(); },
  };
}

/** Homework of the own subjects, with what the own students handed in. */
export function useHomework() {
  const me = useUser(), { pupils, noPupils, retry } = useClasses(), about = useMe(), subjects = about.data?.subjects, taught = useTaught();
  const list = useData<{ homeworks: Given[] }>(`${HAND_INS}?lite=1`, { enabled: !me.isIndividualAccount }), rows = list.data?.homeworks;
  return {
    work: useMemo(() => rows && pupils && subjects && taught.data
      && given(rows, pupils, me._id, subjects.map((s) => s.name), taught.data), [rows, pupils, me._id, subjects, taught.data]),
    failed: (list.isError && !rows) || (about.isError && !subjects) || (taught.isError && !taught.data) || noPupils,
    retry: () => { void list.refetch(); void about.refetch(); void taught.refetch(); retry(); },
  };
}

/** The lessons of one day. The school may not have a timetable: then there are none. */
export function useLessons(day = new Date()) {
  const date = format(day, 'yyyy-MM-dd');
  return useData<Lesson[]>(`/api/timetable?startDate=${date}&endDate=${date}`, { enabled: !useUser().isIndividualAccount });
}

export const REMARKS = '/api/teacher/students/remarks';
/** Remarks on the own students, from all teachers of the school. */
export const useRemarks = () => useData<Remark[]>(REMARKS);
/** Slow on big classes: only for the page of these numbers. Who is switched off does not count. */
export function usePerformance() {
  const q = useData<Doing[]>('/api/teacher/students/performance', { staleTime: 60_000 });
  return { rows: useMemo(() => q.data && (present(q.data) as Doing[]).filter(isActive), [q.data]), failed: q.isError && !q.data,
    retry: () => void q.refetch() };
}

/** Tips of the server for these students. `key`: what they are about, so they are asked for once. */
export function useTips(key: string, summary: ReturnType<typeof forTips> | undefined) {
  return useQuery({
    queryKey: ['v2', 'teacher tips', key], enabled: Boolean(summary?.studentCount),
    queryFn: async () => (await api<{ data: { insights: string } }>('/api/teacher/students/progress-ai-insights',
      { method: 'POST', body: { summary } })).data.insights,
  }).data;
}
