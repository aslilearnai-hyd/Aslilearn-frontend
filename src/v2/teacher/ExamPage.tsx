import { useMemo } from 'react';
import { useParams } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Discuss } from '../shared/Discuss';
import { isExamOf } from '../shared/exam';
import { counted } from '../shared/exam-review';
import { ExamReview } from '../shared/ExamReview';
import { ClassPick, useFilters } from './ClassPick';
import { useClasses } from './data';
import { analyticsOf, useExams } from './exam-data';
import '../shared/office.css';

const LIST = '/teacher/exams';
/** One exam of the own classes, or `big` on the screen of the classroom. */
export function ExamOfClass({ big }: { big?: boolean }) {
  const { id = '' } = useParams<{ id: string }>(), { classes, pupils, failed, noPupils, retry } = useClasses(), { set, cls } = useFilters(classes);
  const { data, isError, refetch } = useExams(undefined, Boolean(classes?.length)), exam = data?.exams.find((e) => e._id === id);
  const who = useMemo(() => exam && pupils && counted(exam, pupils.map((p) =>
    ({ ...p, cls: p.assignedClass && { ...p.assignedClass, id: p.assignedClass._id } })), cls?._id),
    [exam, pupils, cls?._id]);
  const only = cls ? `?class=${cls._id}` : '', here = `${LIST}/${id}`;
  if (!classes || !exam || !who) {
    return (
      <Sheet title="Exam" back={[LIST, 'Exams']}><Card>
        {(data && !exam) || classes?.length === 0 ? <Empty picture="paper" title="This exam is not for your classes"
          text="It may have been deleted, or it is for another class." />
          : failed || noPupils || isError ? <Failed what="The exam" onRetry={() => { retry(); void refetch(); }} />
            : <Loading rows={6} label="Loading the exam" />}
      </Card></Sheet>
    );
  }
  if (big) return <Discuss exam={exam} who={who} url={analyticsOf(id)} here={`${here}/discuss`} back={`${here}${only}`} />;
  const mine = classes.filter((c) => isExamOf(exam, c));
  return (
    <ExamReview discuss key={cls?._id} exam={exam} who={who} url={analyticsOf(id)} here={here} list={LIST} extra={mine.length > 1 && (
      <Card><div className="form-line"><ClassPick classes={mine} value={cls} onChange={(v) => set('class', v)} /></div></Card>
    )} />
  );
}

export default function ExamPage() { return <ExamOfClass />; }
