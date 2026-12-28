import { Sheet } from '../frame/Frame';
import { useAddress } from '../shared/address';
import { isExamOf } from '../shared/exam';
import { ExamList } from '../shared/ExamList';
import { ClassSelect } from './ClassSelect';
import { useClasses } from './data';
import { useExams } from './exam-data';
import { isFinished } from './rules';
import '../shared/office.css';

export default function Exams() {
  const { data, isError, refetch } = useExams(), c = useClasses(), { q, set } = useAddress(), classes = (c.classes ?? []).filter((x) => !isFinished(x)),
    cls = classes.find((x) => x.id === q.get('class'));
  return (
    <Sheet note="Online exams for your school, and how the students did. AsliLearn plans them.">
      <ExamList exams={c.classes && data?.filter((e) => !cls || isExamOf(e, cls))} failed={isError || c.failed} retry={() => { void refetch(); c.retry(); }}
        pick={<ClassSelect hideLabel classes={classes} first={[{ value: '', label: 'All classes' }]} value={cls?.id ?? ''} onChange={(v) => set('class', v)} />}
        href={(e) => `/admin/exams/${e._id}${cls ? `?class=${cls.id}` : ''}`} />
    </Sheet>
  );
}
