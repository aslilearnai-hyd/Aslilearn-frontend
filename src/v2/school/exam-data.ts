import { useMemo } from 'react';
import { useData } from '../data/api';
import { useAddress } from '../shared/address';
import type { ListedExam } from '../shared/ExamList';
import { isExamOf } from '../shared/exam';
import { counted } from '../shared/exam-review';
import { useClasses, usePupils } from './data';
import { isFinished } from './rules';

export const useExams = () => useData<ListedExam[]>('/api/admin/exams/viewable');
/** One exam with the classes it is for. Taken from the list: the page of one exam does not know those that were sat but are not aimed at the school. */
export function useExam(id: string) {
  const list = useExams(), c = useClasses(), p = usePupils(), { q, set } = useAddress(), exam = list.data?.find((e) => e._id === id);
  const classes = exam && c.classes?.filter((x) => !isFinished(x) && isExamOf(exam, x)), cls = classes?.find((x) => x.id === q.get('class'))?.id ?? '';
  const who = useMemo(() => {
    const of = new Map(c.classes?.map((x) => [x.id, x]));
    return exam && c.classes && p.pupils && counted(exam, p.pupils.map((x) => ({ ...x, cls: of.get(x.assignedClass ?? '') })), cls || undefined);
  }, [exam, c.classes, p.pupils, cls]);
  return { exam, classes, all: c.classes, pupils: p.pupils, cls, set, who, gone: Boolean(list.data && !exam), failed: list.isError || c.failed || p.failed,
    retry: () => { void list.refetch(); c.retry(); p.retry(); } };
}
