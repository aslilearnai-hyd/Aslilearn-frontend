import { Link, useParams } from 'wouter';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { stateOf } from '../shared/exam';
import { ExamReview } from '../shared/ExamReview';
import { ClassSelect } from './ClassSelect';
import { useExam } from './exam-data';
import '../shared/office.css';

const LIST = '/admin/exams';
/** While the exam is not there: loading, failed or gone. */
export const NoExam = ({ of: { gone, failed, retry } }: { of: ReturnType<typeof useExam> }) => (
  <Sheet title="Exam" back={[LIST, 'Exams']}><Card>
    {gone ? <Empty picture="paper" title="This exam is not here" text="It may have been deleted, or it is not for your school." /> : failed
      ? <Failed what="The exam" onRetry={retry} /> : <Loading rows={6} label="Loading the exam" />}
  </Card></Sheet>
);

export default function Exam() {
  const { id = '' } = useParams<{ id: string }>(), x = useExam(id), { exam, who, classes, cls, set } = x, here = `${LIST}/${id}`;
  if (!exam || !who || !classes) return <NoExam of={x} />;
  return (
    <ExamReview key={cls} exam={exam} who={who} url={`/api/admin/exams/${id}/question-analytics`} here={here} list={LIST} extra={stateOf(exam) !== 'coming' && (
      <Card><div className="form-line">
        {classes.length > 1 && <ClassSelect classes={classes} first={[{ value: '', label: 'All classes' }]} value={cls} onChange={(v) => set('class', v)} />}
        <Link href={`${here}/tries${cls ? `?class=${cls}` : ''}`} className={buttonClass('plain')}>All tries, by day</Link>
      </div></Card>
    )} />
  );
}
