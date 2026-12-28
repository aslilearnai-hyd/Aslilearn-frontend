import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Link, Redirect } from 'wouter';
import { useApi, useData } from '../data/api';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, Card, Chip, Head, Meter, Row, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { VidyaOrb } from '../kit/VidyaOrb';
import { plural, studyTime, tidy } from '../lib/text';
import { Doors } from '../shared/Doors';
import { newAddress, tips, type Totals, type Usage } from './overview-rules';
import '../shared/office.css';

type Scorer = { studentName: string; schoolName?: string; studentEmail?: string; percentage: number; marks: number; totalMarks: number };
type Office = { adminId: string; adminName: string; adminEmail?: string; schoolName?: string; totalStudents: number; totalExams: number; totalAttempts: number; averageScore: string; usage: Usage | null };
type Live = { topScorersByExam: { examId: string; examTitle: string; topScorers: Scorer[] }[]; adminAnalytics: Office[]; overallMetrics: { totalExams: number; totalExamResults: number; overallAverage: string } };
type Story = { story: string; totals: { total: number; fromLibraryPct: number }; topUnservedTopics: { _id?: { subject?: string; classLabel?: string }; count: number }[] };

function VidyaWeek() {
  const { data } = useApi<Story>('/api/vidya/admin/usage-story?days=7'), safe = useApi<{ alert: string; totals: { safetyBlocks: number } }>('/api/vidya/admin/safety-blocks?days=7').data;
  if (!data) return null;
  return (
    <Card>
      <div className="vidya-week"><VidyaOrb /><div><h2>Vidya in the last 7 days</h2><p className="soft">{tidy(data.story)}</p></div></div>
      {data.totals.total > 0 && <div className="seat"><p><b>Answered from your own library</b><span>{data.totals.fromLibraryPct}%</span></p><Meter value={data.totals.fromLibraryPct} label="Answered from your own library" /></div>}
      {data.topUnservedTopics.length > 0 && <div className="report-group"><h3>Asked, but not in the library</h3><ul className="points-list">{data.topUnservedTopics.slice(0, 5).map((t, i) => <li key={i}>{[t._id?.subject, t._id?.classLabel && `class ${t._id.classLabel}`].filter(Boolean).join(', ')}: {plural(t.count, 'question')}</li>)}</ul></div>}
      {(safe?.totals.safetyBlocks ?? 0) > 0 && <p className="problem">{safe!.alert}</p>}
    </Card>
  );
}

function Best({ exams }: { exams: Live['topScorersByExam'] }) {
  const [id, setId] = useState(''), exam = exams.find((e) => e.examId === id) ?? exams[0];
  if (!exam) return <Card><Head title="Best results" /><Empty picture="trophy" title="No results yet" text="After the first exam its best students show here." /></Card>;
  return (
    <Card>
      <Head title="Best results" note="The first five of an exam, all schools together." />
      <div className="filter"><Select label="Exam" options={exams.map((e) => ({ value: e.examId, label: e.examTitle }))} value={exam.examId} onChange={setId} /></div>
      <ol className="rows best">{exam.topScorers.slice(0, 5).map((s, i) => <Row key={`${s.studentEmail}${i}`} lead={<b className="place">{i + 1}</b>} title={s.studentName} note={s.schoolName || s.studentEmail}><b>{Math.round(s.percentage)}%</b><span className="soft">{s.marks} of {s.totalMarks}</span></Row>)}</ol>
    </Card>
  );
}

const week = (u: Usage | null) => (u ? `${u.studentsAccessed} of ${u.studentsIssued} students, ${u.teachersLoggedIn} of ${u.teachersIssued} teachers, ${studyTime(u.minutesSpent || 0)}` : 'No weekly report yet');
function Offices({ rows }: { rows: Office[] }) {
  const [one, setOne] = useState(''), name = (o: Office) => o.schoolName || o.adminName;
  return (
    <Card>
      <Head title="How the schools do" note="The score is all marks reached of all marks possible, over every exam result." />
      {rows.length > 1 && <div className="filter"><Select label="School" options={[{ value: '', label: 'All schools' }, ...rows.map((o) => ({ value: o.adminId, label: name(o) }))]} value={one} onChange={setOne} /></div>}
      <DataTable label="How the schools do" rows={rows.filter((o) => !one || o.adminId === one)} rowKey={(o) => o.adminId} step={10} empty={<Empty picture="chart" title="No results yet" text="A school shows here after its first exam result." />} columns={[
        { key: 'name', head: 'School', sort: name, cell: (o) => <Link href={`/super-admin/schools/${o.adminId}`} className="person"><span><b>{name(o)}</b><small>{o.adminEmail}</small></span></Link> },
        { key: 'score', head: 'Score', sort: (o) => +o.averageScore, cell: (o) => `${Math.round(+o.averageScore)}%` },
        { key: 'students', head: 'Students', wideOnly: true, sort: (o) => o.totalStudents, cell: (o) => o.totalStudents },
        { key: 'results', head: 'Results', sort: (o) => o.totalAttempts, cell: (o) => `${o.totalAttempts} in ${plural(o.totalExams, 'exam')}` },
        { key: 'week', head: 'Last week', wideOnly: true, cell: (o) => week(o.usage) },
      ]} />
    </Card>
  );
}

export default function Overview() {
  const user = useUser(), totals = useData<Totals>('/api/super-admin/dashboard/stats'), live = useData<Live>('/api/super-admin/analytics/realtime'), t = totals.data, old = newAddress(window.location.hash);
  if (old) return <Redirect to={old} replace />;
  return (
    <Sheet title={`Welcome back, ${user.fullName}`} note="All schools at one glance." actions={<Button look="plain" icon={RefreshCw} busy={totals.isFetching || live.isFetching} onClick={() => { void totals.refetch(); void live.refetch(); }}>Load again</Button>}>
      {!t ? <Card>{totals.isError ? <Failed what="The numbers" onRetry={() => void totals.refetch()} /> : <Loading rows={2} label="Loading the numbers" />}</Card> : <Stats items={[
        { value: t.totalStudents.toLocaleString('en-IN'), title: 'Students', note: `${t.activeStudents} active, ${t.activeStudentsPercentage}%`, picture: 'people' },
        { value: `${Math.round(t.passRate)}%`, title: 'Exams passed', note: `with ${t.passThreshold ?? 40}% or more`, picture: 'certificate' },
        { value: `${live.data ? Math.round(+live.data.overallMetrics.overallAverage) : Math.round(t.averageScore)}%`, title: 'Average score', note: `${t.examResults.toLocaleString('en-IN')} results in ${plural(t.exams, 'exam')}`, picture: 'chart' },
        { value: t.contentVolume.toLocaleString('en-IN'), title: 'Things to learn', note: 'content, videos and exams', picture: 'books' },
      ]} />}
      <Doors to={[{ href: '/super-admin/board', picture: 'certificate', title: 'Asli Exclusive Schools', text: 'All boards on one platform' }, { href: '/super-admin/schools', picture: 'people', text: 'Schools, people and seats' }, { href: '/super-admin/content', picture: 'books', text: 'Subjects, books and videos' }, { href: '/super-admin/analytics', picture: 'chart', text: 'Students, exams and reports' }]} />
      {t && <Card><Head title="What to do next" note="From the numbers of today." /><Boxes>{tips(t).map((x) => <Row key={x.title} lead={<Thing name={x.picture} />} title={x.title} note={x.text} href={x.path}><Chip tone={x.path ? 'warn' : 'ok'}>{x.number}</Chip></Row>)}</Boxes></Card>}
      {live.data ? <><Offices rows={live.data.adminAnalytics} /><Best exams={live.data.topScorersByExam} /><VidyaWeek /></>
        : <Card>{live.isError ? <Failed what="The results" onRetry={() => void live.refetch()} /> : <Loading rows={5} label="Loading the results" />}</Card>}
    </Sheet>
  );
}
