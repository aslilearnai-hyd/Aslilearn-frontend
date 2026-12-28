import { Link, Redirect, useSearch } from 'wouter';
import { subjectDisplayLabel } from '@/lib/subject-names';
import { useApi, useData } from '../data/api';
import { school, useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { useReach } from '../frame/reach';
import { Boxes, Card, Chip, Head, Meter, Row, Stats } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { dayWords } from '../lib/dates';
import { plural } from '../lib/text';
import { Doors } from '../shared/Doors';
import { longName } from '../shared/people';
import { useClasses, usePupils, useStats, useSubjects, useTeachers } from './data';
import { byClass, latestRisks, madeAt, needs, newAddress, type Risk } from './rules';
import '../shared/office.css';

type Numbers = { performanceMetrics: { averageScore: number; totalExamsTaken: number };
  subjectPerformance: { subject: string; averageScore: number; totalExams: number }[] };

/** What needs a hand, and the students of each class. Only for a school that may see its people here. */
function People() {
  const p = usePupils(), c = useClasses(), t = useTeachers(), s = useSubjects(), seats = useStats().data,
    risk = useApi<{ students: Risk[] }>('/api/admin/risk-summary'), risks = risk.data?.students;
  if (!p.pupils || !c.classes || !t.teachers || !s.subjects) {
    const broken = [p, c, t, s].filter((x) => x.failed);
    return <Card>{broken.length ? <Failed what="The lists of your school" onRetry={() => broken.forEach((x) => x.retry())} />
      : <Loading rows={4} label="Loading your school" />}</Card>;
  }
  const open = needs({ pupils: p.pupils, classes: c.classes, teachers: t.teachers, subjects: s.subjects, seats }, longName),
    { of } = byClass(p.pupils, c.classes);
  const most = Math.max(1, ...[...of.values()].map((x) => x.length)), high = latestRisks(risks ?? [], p.pupils);
  return <>
    {(c.classes.length > 0 || p.pupils.length > 0) && <Card>
      <Head title="Needs action" />
      {open.length ? <Boxes>{open.map((n) => <Row key={n.title} lead={<Thing name={n.picture} tone="warn" />} title={n.title} note={n.note}
        href={n.href} />)}</Boxes>
        : <Empty picture="trophy" title="Everything is in order" text="Every student has a class, and every subject of a class has a teacher." />}
    </Card>}
    {risk.isError && !risks && <Card><Failed what="The latest reports" onRetry={() => void risk.refetch()} /></Card>}
    {high.length > 0 && <Card>
      <Head title="Latest reports with a high risk" note="From the reports your school made about its students." />
      <Boxes>{high.map((r) => <Row key={r._id} href={`/admin/students/${r.studentId!._id}`} lead={<Thing name="chart" tone="bad" />}
        title={r.studentId!.fullName} note={[r.studentId!.classNumber && `Class ${r.studentId!.classNumber}`,
          dayWords(madeAt(r._id))].filter(Boolean).join(', ')}>
        {r.riskScore !== null && <Chip tone="bad">Risk {r.riskScore}%</Chip>}</Row>)}</Boxes>
    </Card>}
    <Card>
      <Head title="Students in each class"><Link href="/admin/classes" className="link">See all classes</Link></Head>
      {c.classes.length ? <ul className="bars">{c.classes.map((x) => { const n = of.get(x.id)!.length; return (
        <li key={x.id}><p><b><Link href={`/admin/classes/${x.id}`}>{longName(x)}</Link></b><span>{plural(n, 'student')}</span></p><Meter
          value={(n / most) * 100} label={`Students in ${longName(x)}`} /></li>); })}</ul>
        : <Empty picture="home" title="No classes yet" text="Add the first class. Then add students and put them in it." />}
    </Card>
  </>;
}

function Scores() {
  const { data, isError, refetch } = useData<Numbers>('/api/admin/students/analytics');
  const m = data?.performanceMetrics, subjects = data?.subjectPerformance.filter((s) => s.subject && !/^unknown$/i.test(s.subject)) ?? [];
  return (
    <Card>
      <Head title="Exam results" note={m?.totalExamsTaken ? `${m.averageScore}% on average, over ${plural(m.totalExamsTaken, 'result')}.` : undefined} />
      {!m ? (isError ? <Failed what="The results" onRetry={() => void refetch()} /> : <Loading label="Loading the results" />)
        : !m.totalExamsTaken ? <Empty picture="chart" title="No results yet" text="They come after the first exam of your students." /> : <>
          <ul className="bars">{subjects.map((s) => <li
            key={s.subject}><p><b>{subjectDisplayLabel(s.subject)}</b><span>{Math.round(s.averageScore)}%,
              {plural(s.totalExams, 'result')}</span></p><Meter value={s.averageScore} label={s.subject} /></li>)}</ul>
          <p className="soft points">An exam with several subjects is counted under one of them.</p></>}
    </Card>
  );
}

export default function Home() {
  const user = useUser(), reach = useReach(), stats = useStats(), s = stats.data, old = newAddress(useSearch());
  if (old && reach(old)) return <Redirect to={old} replace />;
  const seats = (all: number) => (all > 0 ? `of ${all.toLocaleString('en-IN')} seats` : 'No limit agreed'), n = (x: number) => x.toLocaleString('en-IN');
  return (
    <Sheet title={`Welcome back, ${user.fullName}`} note={school(user).name}>
      {!s ? <Card>{stats.isError ? <Failed what="The numbers" onRetry={() => void stats.refetch()} />
        : <Loading rows={2} label="Loading the numbers" />}</Card> : <Stats items={[
        { value: n(s.totalStudents), title: 'Students', note: seats(s.licensedStudents), picture: 'people' },
          { value: n(s.totalTeachers), title: 'Teachers', note: seats(s.licensedTeachers), picture: 'learn' },
        { value: n(s.totalClasses), title: 'Classes', note: 'in your school', picture: 'home' },
          { value: n(s.activeUsers), title: 'Can sign in', note: 'of the students', picture: 'practice' },
      ]} />}
      <Doors to={[{ href: '/admin/students', picture: 'people', text: 'Add, move and find students' },
        { href: '/admin/teachers', picture: 'learn', text: 'Subjects and classes of each' },
          { href: '/admin/exams', picture: 'notebook', text: 'Results, ranking and papers' },
            { href: '/admin/calendar', picture: 'calendar', text: 'Exams, holidays and events' }]} />
      {reach('/admin/students') && <People />}
      {reach('/admin/exams') && <Scores />}
    </Sheet>
  );
}
