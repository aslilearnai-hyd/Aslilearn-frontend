import { Sheet } from '../frame/Frame';
import { Card, Head, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Empty, Failed, Loading } from '../kit/States';
import { plural, studyTime } from '../lib/text';
import { NoClass } from './Classes';
import { ClassPick, useFilters } from './ClassPick';
import { useClasses, useHomework, usePerformance, useRemarks, useTips } from './data';
import { forTips, handedBy, numbersOf, type Doing } from './progress-rules';
import { Person } from './Person';
import { longName } from './rules';
import '../shared/office.css';
import './teacher.css';

const percent = (n: number | null) => (n === null ? '–' : `${Math.round(n)}%`);

export default function Progress() {
  const { classes } = useClasses(), { set, cls } = useFilters(classes), id = cls?._id ?? '', { work } = useHomework();
  const { rows: all, failed, retry } = usePerformance(), remarks = useRemarks().data;
  const rows = all?.filter((r) => !cls || r.assignedClass?._id === id) ?? [], n = numbersOf(rows), name = cls ? longName(cls) : 'All classes';
  const tips = useTips(`${id} ${all?.length} ${work?.length} ${remarks?.length}`, all && work && remarks && forTips(name, rows, work, remarks));
  if (classes && !classes.length) return <Sheet><NoClass /></Sheet>;
  return (
    <Sheet note="How your students do: exams, lessons, time and homework.">
      {(classes?.length ?? 0) > 1 && (
        <Card><div className="form-line"><ClassPick classes={classes!} value={cls} onChange={(v) => set('class', v)} /></div></Card>
      )}
      {!all ? <Card>{failed ? <Failed what="The progress" onRetry={retry} />
        : <Loading rows={6} label="Counting. With many students this takes a moment" />}</Card> : <>
        <Stats items={[
          { value: percent(n.exam), title: 'Average in exams', note: `${plural(n.wrote, 'student')} wrote one`, picture: 'paper' },
          { value: percent(n.progress), title: 'Overall progress', note: 'Average of all students', picture: 'chart' },
          { value: n.minutes === null ? '–' : studyTime(n.minutes), title: 'Time on a day', note: `${plural(n.here, 'student')} studied in 30 days`,
            picture: 'clock' },
        ]} />
        {tips && <Card><Head title="What to do next" note="Made from these numbers with fixed rules." /><p className="tips">{tips}</p></Card>}
        <Card>
          <Head title={name} note={plural(rows.length, 'student')} />
          <DataTable<Doing> label="Progress of students" rows={rows} rowKey={(r) => r._id}
            empty={<Empty picture="people" title="Nobody is in this class yet" text="The school office adds the students." />} columns={[
              { key: 'name', head: 'Student', sort: (r) => r.fullName, cell: (r) => <Person of={r} /> },
              { key: 'exams', head: 'Exams', sort: (r) => r.performance.averagePercentage, cell: ({ performance: p }) => (
                p.totalExams ? `${percent(p.averagePercentage)} in ${plural(p.totalExams, 'exam')}` : 'None yet'
              ) },
              { key: 'progress', head: 'Overall', sort: (r) => r.performance.overallProgress, cell: (r) => percent(r.performance.overallProgress) },
              { key: 'lessons', head: 'Lessons finished', wideOnly: true, sort: (r) => r.performance.learningProgress,
                cell: (r) => percent(r.performance.learningProgress) },
              { key: 'time', head: 'Time on a day', wideOnly: true, sort: (r) => r.performance.dailyAverageWatchTime, cell: (r) => (
                r.performance.dailyAverageWatchTime ? studyTime(r.performance.dailyAverageWatchTime) : '–'
              ) },
              { key: 'homework', head: 'Homework', sort: (r) => (work ? handedBy(work, r._id).handed : 0), cell: (r) => {
                const h = handedBy(work ?? [], r._id); return !work ? '–' : h.all ? `${h.handed} of ${h.all}` : 'None';
              } },
            ]} />
        </Card>
      </>}
    </Sheet>
  );
}
