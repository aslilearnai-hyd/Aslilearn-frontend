import { Sheet } from '../frame/Frame';
import { Chip } from '../kit/basics';
import { plural } from '../lib/text';
import { ExamList } from '../shared/ExamList';
import { NoClass } from './Classes';
import { ClassPick, useFilters } from './ClassPick';
import { useClasses } from './data';
import { useExams, type TeacherExam } from './exam-data';
import '../shared/office.css';

export default function Exams() {
  const { classes, failed, retry } = useClasses(), { set, cls } = useFilters(classes), { data, isError, refetch } = useExams(cls, Boolean(classes?.length));
  if (classes && !classes.length) return <Sheet><NoClass /></Sheet>;
  return (
    <Sheet note="Online exams of your classes, and how your students did.">
      <ExamList<TeacherExam> exams={classes && data?.exams} failed={failed || isError} retry={() => { retry(); void refetch(); }}
        pick={<ClassPick hideLabel classes={classes ?? []} value={cls} onChange={(v) => set('class', v)} />}
          href={(e) => `/teacher/exams/${e._id}${cls ? `?class=${cls._id}` : ''}`}
        end={(e, state) => state !== 'coming' && <Chip tone={e.studentsAttempted ? 'info' : 'warn'}>{e.studentsAttempted
          ? plural(e.studentsAttempted, 'result') : 'No results'}</Chip>} />
    </Sheet>
  );
}
