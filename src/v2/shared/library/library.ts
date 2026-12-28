import { useMemo } from 'react';
import { normalizeClassNumber } from '@/lib/exam-classes';
import { prepareStudentLearningPathSubjects } from '@/lib/learning-path-subjects';
import { useApi, useData } from '../../data/api';
import { useUser } from '../../data/session';
import { open } from '../../frame/access';
import { isLesson, kindOf, named, type Content } from '../lesson';

type Subject = { _id: string; name: string; classNumber?: string };
/** What differs between the two portals that look into the library. `giver` puts the lessons in. */
const OF = {
  teacher: { api: '/api/teacher', home: '/teacher', giver: 'Your school', none: 'Your school gives you your subjects. Then their books and videos show here.' },
  admin: { api: '/api/admin', home: '/admin', giver: 'AsliLearn', none: 'AsliLearn sets up the subjects. Then their books and videos show here.' },
};
export const usePortal = () => OF[useUser().role as keyof typeof OF];

/** The library of the own subjects, in one answer. An IIT subject stands with its board subject, as students see it. */
export function useLibrary() {
  const { api } = usePortal(), names = useData<Subject[]>(`${api}/subjects`), list = useData<Content[]>(`${api}/asli-prep-content?surface=learning-path`);
  const contents = useMemo(() => list.data && named(list.data.filter(isLesson)), [list.data]); // homework has its own page
  // the server sends lessons of IIT subjects that its own list of subjects leaves out
  const subjects = useMemo(() => names.data && contents && prepareStudentLearningPathSubjects<Subject & { mergedSubjectIds?: string[] }>(
    [...new Map([...contents.flatMap((c) => c.subject ?? []), ...names.data].map((s) => [s._id, s as Subject])).values()]), [names.data, contents]);
  return {
    subjects, contents,
    failed: (names.isError && !names.data) || (list.isError && !list.data), retry: () => { void names.refetch(); void list.refetch(); },
  };
}

/** Videos of the IIT tracks. When there are none, the server says why. */
export function useEduOtt() {
  const on = open({ feature: 'Edu OTT' }, useUser()), { api } = usePortal();
  const list = useApi<{ data: Content[]; message?: string; meta?: { iitBrowseFallback?: boolean } }>(`${api}/asli-prep-content?surface=eduott&type=Video`, { enabled: on });
  const rows = list.data?.data;
  return { on, contents: useMemo(() => rows && named(rows), [rows]), message: list.data?.message,
    /** Only to look at: the school has no IIT track, so its students do not get them. */ preview: Boolean(list.data?.meta?.iitBrowseFallback), failed: list.isError && !list.data,
    retry: () => void list.refetch() };
}

/** One lesson and all it stands among. `undefined` while loading, null when it is gone. */
export function useLesson(id: string | null) {
  const own = useLibrary(), ott = useEduOtt();
  const here = own.contents?.find((c) => c._id === id), there = ott.contents?.find((c) => c._id === id);
  const all = !id || (own.contents && (!ott.on || ott.contents)) ? null : undefined;
  return {
    lesson: here ?? there ?? all, all: (here ? own.contents : ott.contents) ?? [], video: !here && Boolean(there),
    failed: !here && !there && (own.failed || ott.failed), retry: () => { own.retry(); if (ott.failed) ott.retry(); },
  };
}

/** The page of a lesson: a book has a reader of its own. */
export function useLessonPath() {
  const { home } = usePortal();
  return (c: Content) => (kindOf(c) === 'book' ? `/pdf-reader?lesson=${c._id}` : `${home}/lesson?id=${c._id}`);
}
export const classOf = (c: Content) => normalizeClassNumber(c.classNumber);
/** The classes the lessons are for: 8, 9, 10. */
export const classesIn = (list: Content[]) => [...new Set(list.map(classOf))].filter(Boolean).sort((a, b) => Number(a) - Number(b));
